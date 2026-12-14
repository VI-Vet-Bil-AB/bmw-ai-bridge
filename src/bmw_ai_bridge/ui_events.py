from __future__ import annotations

import json
import os
import threading
import time
import uuid
from contextlib import contextmanager
from pathlib import Path
from typing import Any

from .arbiter import VehicleBusArbiter
from .config import BridgeConfig

# Tools that actively talk to the vehicle bus (ENET / ICOM / K+DCAN)
LIVE_BUS_TOOLS: frozenset[str] = frozenset({
    "vehicle_discover_enet",
    "vehicle_connect",
    "vehicle_snapshot_backup",
    "vehicle_safety_preflight",
    "vehicle_health_report",
    "vehicle_pre_purchase_audit",
    "esys_read_vcm",
    "esys_fa_edit",
    "esys_svt_tal_calculate",
    "esys_coding_execute",
    "esys_tal_execute",
    "esys_fsc_swt",
    "esys_ecu_advanced",
    "esys_secure_diagnostics",
    "ista_vehicle_test",
    "ista_calculate_test_plan",
    "ista_abl_session",
    "ista_test_automation_workflow",
    "ista_measures_plan",
    "ediabas_run_job",
    "ediabas_live_telemetry",
    "ediabas_clear_faults",
})

# High-risk mutating tools whose live execution engages the Coding/Flash Shield
HIGH_RISK_MUTATING_TOOLS: frozenset[str] = frozenset({
    "esys_coding_execute",
    "esys_tal_execute",
    "esys_fsc_swt",
    "esys_ecu_advanced",
    "esys_secure_diagnostics",
    "esys_fa_edit",
    "esys_read_vcm",
    "esys_svt_tal_calculate",
    "ista_abl_session",
    "ista_test_automation_workflow",
    "ediabas_clear_faults",
    "ediabas_run_job",
})

_MAX_LOG_BYTES = 1_500_000
_KEEP_TAIL_LINES = 300


def _tr(pl: str, en: str, sv: str) -> dict[str, str]:
    """UI text in the cockpit's three languages (PL is the legacy *_pl value)."""
    return {"pl": pl, "en": en, "sv": sv}


def _tr_same(text: str) -> dict[str, str]:
    """Untranslatable payload (tool error text, identifiers): same in every language."""
    return {"pl": text, "en": text, "sv": text}

def _short_val(val: Any, max_len: int = 64) -> str:
    if val is None:
        return ""
    if isinstance(val, bool):
        return "tak" if val else "nie"
    if isinstance(val, (int, float)):
        return str(val)
    if isinstance(val, list):
        if not val:
            return "[]"
        head = ", ".join(str(x) for x in val[:4])
        return f"[{head}{', ...' if len(val) > 4 else ''}]"
    s = str(val).strip()
    if len(s) > max_len:
        return s[: max_len - 3] + "..."
    return s


def _sanitize_kwargs_preview(kwargs: dict[str, Any]) -> dict[str, Any]:
    out: dict[str, Any] = {}
    for k, v in kwargs.items():
        if v in (None, "", [], {}):
            continue
        if k == "confirm_plan_hash" and isinstance(v, str) and len(v) > 12:
            out[k] = v[:12] + "..."
        elif isinstance(v, (str, int, float, bool)):
            out[k] = v if not isinstance(v, str) or len(v) <= 120 else v[:117] + "..."
        elif isinstance(v, list):
            out[k] = f"[{len(v)} items]"
        elif isinstance(v, dict):
            out[k] = f"{{{len(v)} keys}}"
    return out


def narrate_mcp_event(
    tool_name: str,
    kwargs: dict[str, Any],
    *,
    stage: str = "start",
    result: dict[str, Any] | None = None,
    duration_ms: float | None = None,
) -> dict[str, Any]:
    """Deterministic Polish Mission-Control narrator for all 40 MCP tools (zero LLM tokens, zero latency)."""
    t = (tool_name or "").strip()
    kw = kwargs or {}
    res = result if isinstance(result, dict) else {}

    dry_run = kw.get("dry_run")
    if t == "esys_read_vcm":
        is_live_write = (dry_run is False) and str(kw.get("vcm_target") or "").strip().upper().startswith("WRITE_")
    elif t == "esys_svt_tal_calculate":
        svt_inspect = str(kw.get("svt_action") or "").strip().lower() in ("describe", "edit")
        is_live_write = (dry_run is False) and not svt_inspect and str(kw.get("idr_mode") or "").strip().lower() in ("backup_live", "restore_live")
    else:
        is_live_write = (t in HIGH_RISK_MUTATING_TOOLS) and (dry_run is False)
    vin = str(kw.get("vin") or res.get("vin") or "").strip().upper()
    raw_sgbd_list = kw.get("sgbd_list")
    sgbd_list_str = ",".join(str(x).strip() for x in raw_sgbd_list if str(x).strip()) if isinstance(raw_sgbd_list, list) else str(raw_sgbd_list or "").strip()
    ecu = str(kw.get("sgbd") or kw.get("ecu") or kw.get("ecu_addr_hex") or kw.get("ecu_diag_hex") or sgbd_list_str or kw.get("caf_id") or "").strip()

    phase = "SYSTEM"
    badge = "READ"
    severity = "info"
    title = _tr(f"AI wywołuje narzędzie {t}", f"AI is calling tool {t}", f"AI anropar verktyget {t}")
    detail = _tr_same("")
    auto_follow: dict[str, Any] | None = None

    if t in ("bridge_doctor", "bridge_setup"):
        phase = "SYSTEM"
        title = _tr("Sprawdzanie kondycji mostka (E-Sys, PSdZData, ISTA+, EDIABAS)", "Checking bridge health (E-Sys, PSdZData, ISTA+, EDIABAS)", "Kontrollerar bryggans status (E-Sys, PSdZData, ISTA+, EDIABAS)")
        detail = _tr("Weryfikacja workerów, baz SQLite i konfiguracji interfejsu.", "Verifying workers, SQLite databases and interface configuration.", "Verifierar workers, SQLite-databaser och gränssnittskonfiguration.")
    elif t == "vehicle_discover_enet":
        phase = "CONNECT"
        title = _tr("Wykrywanie interfejsu i pojazdu w sieci (ENET / ICOM / K+DCAN)", "Detecting interface and vehicle on the network (ENET / ICOM / K+DCAN)", "Söker gränssnitt och fordon i nätverket (ENET / ICOM / K+DCAN)")
        detail = _tr("Skanowanie bramy ZGW/BDC i dostępnych portów diagnostycznych.", "Scanning the ZGW/BDC gateway and available diagnostic ports.", "Skannar ZGW/BDC-gatewayen och tillgängliga diagnosportar.")
    elif t == "vehicle_connect":
        phase = "CONNECT"
        title = _tr(f"Łączenie z autem i odczyt telemetrii bazowej{f' ({vin})' if vin else ''}", f"Connecting to the vehicle and reading baseline telemetry{f' ({vin})' if vin else ''}", f"Ansluter till fordonet och läser grundtelemetri{f' ({vin})' if vin else ''}")
        detail = _tr("Odczyt VIN, napięcia akumulatora KL30, obrotów silnika i prędkości.", "Reading VIN, KL30 battery voltage, engine RPM and speed.", "Läser VIN, KL30-batterispänning, motorvarvtal och hastighet.")
    elif t == "vehicle_safety_preflight":
        phase = "SAFETY"
        badge = "SAFETY"
        title = _tr(f"Weryfikacja warunków bezpieczeństwa (SafetyGate){f' dla {vin}' if vin else ''}", f"Checking safety conditions (SafetyGate){f' for {vin}' if vin else ''}", f"Kontrollerar säkerhetsvillkor (SafetyGate){f' för {vin}' if vin else ''}")
        detail = _tr("Sprawdzanie KL30, RPM=0, prędkości 0 km/h, backupu i ochrony DME.", "Checking KL30, RPM=0, speed 0 km/h, backup and DME protection.", "Kontrollerar KL30, RPM=0, hastighet 0 km/h, backup och DME-skydd.")
    elif t in ("vehicle_health_report", "vehicle_pre_purchase_audit"):
        phase = "DIAGNOSIS"
        title = _tr("Pełny skan zdrowia ECU i pamięci błędów DTC" if t == "vehicle_health_report" else "Audyt przedzakupowy pojazdu (DTC, przebiegi ECU, EDR/ACSM)", "Full ECU health scan and DTC memory" if t == "vehicle_health_report" else "Pre-purchase vehicle audit (DTC, ECU mileage, EDR/ACSM)", "Fullständig hälsoskanning av styrdon och felkodsminne" if t == "vehicle_health_report" else "Köpbesiktning av fordonet (DTC, styrdonens mätarställning, EDR/ACSM)")
        detail = _tr("Odpytywanie sterowników i korelacja błędów z bazą ISTA+.", "Querying ECUs and correlating faults with the ISTA+ database.", "Frågar styrdonen och matchar felen mot ISTA+-databasen.")
        if stage == "end" and res.get("ok"):
            raw_dtcs = McpUiEventBus._extract_snapshot_dtcs(res)
            raw_ecus = res.get("ecus") or []
            auto_follow = {
                "type": "health_report",
                "title": "Raport zdrowia pojazdu",
                "vin": vin,
                "export_path": res.get("export_json_path") or res.get("export_md_path") or res.get("export_path") or "",
                "summary": {
                    "dtc_count": (
                        res.get("total_dtcs")
                        if res.get("total_dtcs") is not None
                        else (res.get("dtc_count") if res.get("dtc_count") is not None else len(raw_dtcs))
                    ),
                    "ecus_scanned": (
                        res.get("responding_ecus")
                        if res.get("responding_ecus") is not None
                        else (res.get("ecus_scanned") if res.get("ecus_scanned") is not None else len(raw_ecus))
                    ),
                    "voltage_v": res.get("voltage_v"),
                    "rpm": res.get("rpm"),
                },
                "dtcs": raw_dtcs[:40],
                "ecus": raw_ecus[:40],
            }
    elif t in ("vehicle_snapshot_backup", "vehicle_backups_manage"):
        phase = "BACKUP"
        badge = "BACKUP"
        title = _tr("Tworzenie kopii zapasowej pojazdu (FA, SVT, NCD, FSC, DTC)" if t == "vehicle_snapshot_backup" else "Przegląd i weryfikacja integralności kopii zapasowych", "Creating vehicle backup (FA, SVT, NCD, FSC, DTC)" if t == "vehicle_snapshot_backup" else "Reviewing and verifying backup integrity", "Skapar backup av fordonet (FA, SVT, NCD, FSC, DTC)" if t == "vehicle_snapshot_backup" else "Granskar och verifierar backupernas integritet")
        detail = _tr(f"Archiwizacja / kontrola SHA-256{f' dla VIN {vin}' if vin else ''}.", f"Archiving / SHA-256 check{f' for VIN {vin}' if vin else ''}.", f"Arkivering / SHA-256-kontroll{f' för VIN {vin}' if vin else ''}.")
    elif t == "ista_fault_lookup":
        phase = "ISTA_RESEARCH"
        fc = str(kw.get("fault_code") or kw.get("fault_hex") or "").strip().upper()
        title = _tr(f"Analiza błędu DTC {fc or '(zapytanie)'} w bazie ISTA+ 4.62", f"Analysing DTC {fc or '(query)'} in the ISTA+ 4.62 database", f"Analyserar felkod {fc or '(sökning)'} i ISTA+ 4.62-databasen")
        detail = _tr("Wyszukiwanie opisu usterki, możliwych przyczyn i powiązanych dokumentów naprawczych.", "Looking up the fault description, possible causes and related repair documents.", "Söker felbeskrivning, möjliga orsaker och tillhörande reparationsdokument.")
        if fc:
            auto_follow = {"type": "fault", "fault_hex": fc, "title": f"ISTA+ DTC {fc}"}
    elif t == "ista_get_document":
        phase = "ISTA_RESEARCH"
        doc_id = str(kw.get("doc_id") or "").strip()
        title = _tr(f"Otwieranie dokumentu naprawczego ISTA+ ({doc_id or 'doc'})", f"Opening ISTA+ repair document ({doc_id or 'doc'})", f"Öppnar ISTA+-reparationsdokument ({doc_id or 'doc'})")
        detail = _tr("Ładowanie instrukcji krok-po-kroku, procedur serwisowych i grafik.", "Loading step-by-step instructions, service procedures and graphics.", "Laddar steg-för-steg-instruktioner, serviceprocedurer och bilder.")
        if doc_id:
            auto_follow = {"type": "document", "doc_id": doc_id, "title": f"Dokument ISTA+ {doc_id}"}
    elif t == "ista_wiring_diagram":
        phase = "ISTA_RESEARCH"
        w_ref = str(kw.get("export_stream_id") or kw.get("query") or "").strip()
        title = _tr(f"Analiza schematu elektrycznego SSP ({w_ref or 'szukanie'})", f"Analysing SSP wiring diagram ({w_ref or 'search'})", f"Analyserar SSP-kopplingsschema ({w_ref or 'sökning'})")
        detail = _tr("Przegląd pinoutów, połączeń magistrali i schematu SVG.", "Reviewing pinouts, bus connections and the SVG diagram.", "Granskar pinouts, bussanslutningar och SVG-schemat.")
        if kw.get("export_stream_id") is not None:
            sid_str = str(kw["export_stream_id"]).strip()
            if stage == "end" and res.get("ok"):
                raw_out_p = str(res.get("output_path") or res.get("export_path") or res.get("saved_path") or "").strip()
                media_fname = Path(raw_out_p).name if raw_out_p else ""
                if not media_fname:
                    ext = str(res.get("ext") or res.get("format") or "svg").strip().lstrip(".").lower() or "svg"
                    media_fname = f"ista_stream_{sid_str}.{ext}"
                auto_follow = {
                    "type": "wiring",
                    "stream_id": sid_str,
                    "media_filename": media_fname,
                    "title": f"Schemat SSP stream {sid_str}",
                }
        elif stage == "end" and res.get("ok"):
            top_doc = ""
            top_dtype = ""
            top_source_db = ""
            top_matches = res.get("matches") or res.get("results") or []
            if isinstance(top_matches, list) and top_matches and isinstance(top_matches[0], dict):
                top_doc = str(top_matches[0].get("doc_id") or top_matches[0].get("id") or "").strip()
                top_dtype = str(top_matches[0].get("doc_type") or top_matches[0].get("info_type") or "").strip().upper()
                top_source_db = str(top_matches[0].get("source_db") or "").strip()
            if top_doc:
                is_ssp_hit = (not top_dtype) or ("SSP" in top_dtype)
                auto_follow = {
                    "type": "wiring" if is_ssp_hit else "document",
                    "doc_id": top_doc,
                    **({"source_db": top_source_db} if top_source_db else {}),
                    "title": f"{'Schemat SSP' if is_ssp_hit else 'Dokument ISTA+'} {top_doc}",
                }
            elif w_ref:
                auto_follow = {"type": "wiring", "query": w_ref, "title": f"Schemat SSP ({w_ref})"}
        elif w_ref:
            auto_follow = {"type": "wiring", "query": w_ref, "title": f"Schemat SSP ({w_ref})"}
    elif t in ("ista_search_documents", "ista_component_lookup", "ista_torques_and_specs", "ista_vin_decode"):
        phase = "ISTA_RESEARCH"
        q = _short_val(kw.get("query") or kw.get("component_id") or kw.get("doc_id") or kw.get("vin") or "")
        labels = {
            "ista_search_documents": _tr(f"Przeszukiwanie bazy dokumentów ISTA+ («{q}»)", f"Searching the ISTA+ document database («{q}»)", f"Söker i ISTA+-dokumentdatabasen («{q}»)"),
            "ista_component_lookup": _tr(f"Analiza komponentu / pinoutu ISTA+ ({q})", f"Analysing ISTA+ component / pinout ({q})", f"Analyserar ISTA+-komponent / pinout ({q})"),
            "ista_torques_and_specs": _tr(f"Sprawdzanie momentów dokręcania i płynów ({q})", f"Checking tightening torques and fluids ({q})", f"Kontrollerar åtdragningsmoment och vätskor ({q})"),
            "ista_vin_decode": _tr(f"Dekodowanie VIN offline ({q})", f"Decoding VIN offline ({q})", f"Avkodar VIN offline ({q})"),
        }
        title = labels[t]
        detail = _tr("Zapytanie do lokalnej bazy ISTA+ SQLite (zero ruchu na aucie).", "Query to the local ISTA+ SQLite database (no traffic to the vehicle).", "Fråga mot den lokala ISTA+ SQLite-databasen (ingen trafik mot fordonet).")
        if t == "ista_component_lookup" and str(kw.get("mode") or "").strip().lower() == "inspect_svg" and kw.get("doc_id"):
            did_str = str(kw["doc_id"]).strip()
            auto_follow = {"type": "wiring", "doc_id": did_str, "title": f"Schemat SSP {did_str}"}
    elif t in ("ista_vehicle_test", "ista_calculate_test_plan", "ista_measures_plan", "ista_service_functions_list"):
        phase = "DIAGNOSIS"
        title = {
            "ista_vehicle_test": _tr("Test pojazdu ISTA+ (identyfikacja i odczyt błędów)", "ISTA+ vehicle test (identification and fault read-out)", "ISTA+-fordonstest (identifiering och avläsning av fel)"),
            "ista_calculate_test_plan": _tr("Obliczanie planu testów ISTA+ dla wykrytych usterek", "Calculating the ISTA+ test plan for detected faults", "Beräknar ISTA+-testplan för upptäckta fel"),
            "ista_measures_plan": _tr("Analiza planu działań (Measures Plan / SVT)", "Analysing the measures plan (Measures Plan / SVT)", "Analyserar åtgärdsplanen (Measures Plan / SVT)"),
            "ista_service_functions_list": _tr("Przegląd katalogu procedur serwisowych i ABL", "Reviewing the service procedure and ABL catalogue", "Granskar katalogen med serviceprocedurer och ABL"),
        }[t]
        detail = _tr("Diagnostyka ekspercka ISTA+.", "ISTA+ expert diagnostics.", "ISTA+ expertdiagnostik.")
    elif t in ("ista_abl_session", "ista_test_automation_workflow"):
        act = str(kw.get("workflow") or kw.get("mode") or kw.get("action") or "workflow").strip()
        if is_live_write:
            phase = "SERVICE_LIVE"
            badge = "LIVE WRITE"
            severity = "warning"
            title = _tr(f"Wykonanie procedury serwisowej ISTA/ABL na żywo ({act})", f"Running live ISTA/ABL service procedure ({act})", f"Kör ISTA/ABL-serviceprocedur live ({act})")
            detail = _tr("Aktywna komunikacja serwisowa — nie przerywaj zasilania ani połączenia.", "Active service communication. Do not interrupt power or the connection.", "Aktiv servicekommunikation. Bryt inte strömmen eller anslutningen.")
        else:
            phase = "DIAGNOSIS"
            badge = "DRY-RUN" if dry_run is True else "READ"
            title = _tr(f"Przygotowanie / podgląd procedury ISTA ({act})", f"Preparing / previewing ISTA procedure ({act})", f"Förbereder / förhandsgranskar ISTA-procedur ({act})")
            detail = _tr("Tryb analizy lub symulacji (bez mutacji pojazdu).", "Analysis or simulation mode (no change to the vehicle).", "Analys- eller simuleringsläge (ingen ändring i fordonet).")
    elif t == "esys_cafd_inspect_search":
        mode = str(kw.get("mode") or "search").strip().lower()
        q = _short_val(kw.get("query") or kw.get("caf_id") or "")
        if mode in ("save_name", "delete_name"):
            phase = "REVERSE_ENG"
            badge = "RE / OCM"
            cid = kw.get('caf_id') or ''
            if mode == "delete_name":
                title = _tr(f"Usuwanie nazwy CAFD z OpenCAFDMap ({cid})", f"Removing CAFD name from OpenCAFDMap ({cid})", f"Tar bort CAFD-namn från OpenCAFDMap ({cid})")
            else:
                title = _tr(f"Zapisywanie odkrytej nazwy CAFD w OpenCAFDMap ({cid})", f"Saving discovered CAFD name in OpenCAFDMap ({cid})", f"Sparar upptäckt CAFD-namn i OpenCAFDMap ({cid})")
            detail = _tr("Aktualizacja lokalnej bazy reverse-engineering my_names.tsv.", "Updating the local reverse-engineering database my_names.tsv.", "Uppdaterar den lokala reverse engineering-databasen my_names.tsv.")
        elif mode == "read_ncd_live" and dry_run is False:
            phase = "CODING_RESEARCH"
            badge = "LIVE READ"
            title = _tr(f"Odczyt NCD na żywo z pojazdu ({ecu or 'CAFD'})", f"Reading NCD live from the vehicle ({ecu or 'CAFD'})", f"Läser NCD live från fordonet ({ecu or 'CAFD'})")
            detail = _tr("Aktywny odczyt z magistrali pojazdu (bez zapisu).", "Active read on the vehicle bus (no write).", "Aktiv avläsning på fordonets buss (ingen skrivning).")
        else:
            phase = "CODING_RESEARCH"
            badge = "E-SYS"
            title = _tr(f"Dekodowanie i przeszukiwanie CAFD przez OpenCAFDMap ({q})", f"Decoding & searching CAFD via OpenCAFDMap ({q})", f"Avkodar och söker i CAFD via OpenCAFDMap ({q})")
            detail = _tr("Rozwiązywanie skróconych nazw ('.') i mapowanie opcji FDL offline.", "Resolving trimmed names ('.') and mapping FDL options offline.", "Löser upp förkortade namn ('.') och mappar FDL-alternativ offline.")
    elif t == "esys_fdl_patch_ncd":
        phase = "CODING_PREP"
        badge = "FDL / CHEAT"
        if kw.get("save_cheatsheet"):
            title = _tr("Zapisywanie kodu FDL do Cheat Sheet XML", "Saving FDL code to cheat sheet XML", "Sparar FDL-kod i cheat sheet-XML")
            detail = _tr("Tworzenie trwałego przepisu kodowania (walidacja PSdZ i [UNDO] zależą od wyniku).", "Creating a persistent coding recipe (PSdZ validation and [UNDO] depend on the result).", "Skapar ett beständigt kodningsrecept (PSdZ-validering och [UNDO] beror på resultatet).")
        elif str(kw.get("delete_cheat_id") or "").strip():
            title = _tr(f"Usuwanie wpisu Cheat Sheet ({_short_val(kw.get('delete_cheat_id'))})", f"Removing cheat sheet entry ({_short_val(kw.get('delete_cheat_id'))})", f"Tar bort cheat sheet-post ({_short_val(kw.get('delete_cheat_id'))})")
            detail = _tr("Usuwanie wpisu z lokalnego katalogu XML (bez pojazdu).", "Removing an entry from the local XML catalog (no vehicle).", "Tar bort en post ur den lokala XML-katalogen (inget fordon).")
        elif kw.get("search_cheatsheets"):
            title = _tr(f"Przeszukiwanie Cheat Sheetów FDL («{_short_val(kw.get('search_cheatsheets'))}»)", f"Searching FDL cheat sheets («{_short_val(kw.get('search_cheatsheets'))}»)", f"Söker i FDL-cheat sheets («{_short_val(kw.get('search_cheatsheets'))}»)")
            detail = _tr("Dopasowywanie gotowych kodowań z 23 plików XML.", "Matching ready-made codings from 23 XML files.", "Matchar färdiga kodningar från 23 XML-filer.")
        elif kw.get("list_cheatsheets"):
            title = _tr("Lista Cheat Sheetów FDL", "Listing FDL cheat sheets", "Listar FDL-cheat sheets")
            detail = _tr("Przegląd lokalnego katalogu XML (bez pojazdu).", "Browsing the local XML catalog (no vehicle).", "Bläddrar i den lokala XML-katalogen (inget fordon).")
        else:
            title = _tr(f"Patchowanie pliku NCD offline ({ecu or 'CAFD'})", f"Patching NCD file offline ({ecu or 'CAFD'})", f"Patchar NCD-fil offline ({ecu or 'CAFD'})")
            detail = _tr("Podgląd / generowanie zmodyfikowanego pliku NCD bez zapisu do auta.", "Previewing / generating a modified NCD file without writing to the vehicle.", "Förhandsgranskar / genererar en ändrad NCD-fil utan att skriva till fordonet.")
    elif t in ("esys_diff_compare", "esys_coding_plan_diff", "esys_kis_explorer"):
        phase = "CODING_PREP"
        badge = "DIFF / E-SYS"
        title = {
            "esys_diff_compare": _tr(f"Porównywanie zmian przed/po ({kw.get('mode') or 'diff'})", f"Comparing before/after changes ({kw.get('mode') or 'diff'})", f"Jämför ändringar före/efter ({kw.get('mode') or 'diff'})"),
            "esys_coding_plan_diff": _tr("Obliczanie różnic planu kodowania (VO/FA vs aktualne NCD)", "Computing coding plan diff (VO/FA vs current NCD)", "Beräknar skillnader i kodningsplanen (VO/FA mot aktuella NCD)"),
            "esys_kis_explorer": _tr("Analiza bazy PSdZ KIS / I-Level / SWE", "Inspecting PSdZ KIS / I-Level / SWE database", "Granskar PSdZ-databasen KIS / I-Level / SWE"),
        }[t]
        detail = _tr("Analiza offline plików E-Sys.", "Offline E-Sys file analysis.", "Offlineanalys av E-Sys-filer.")
        if t == "esys_diff_compare" and stage == "end" and res.get("ok"):
            raw_diffs = res.get("diffs") or res.get("differences")
            norm_diffs: list[dict[str, Any]] = []
            diff_total: int | None = res.get("diff_count")
            if isinstance(raw_diffs, list):
                norm_diffs = [d for d in raw_diffs if isinstance(d, dict)]
            elif any(k in res for k in ("added_ecus", "removed_ecus", "changed_ecus")):
                for item in res.get("added_ecus") or []:
                    norm_diffs.append({"group": "SVT", "key": str(item.get("diag_addr") or item.get("base_variant") or item) if isinstance(item, dict) else str(item), "before": "—", "after": "ADDED"})
                for item in res.get("removed_ecus") or []:
                    norm_diffs.append({"group": "SVT", "key": str(item.get("diag_addr") or item.get("base_variant") or item) if isinstance(item, dict) else str(item), "before": "PRESENT", "after": "REMOVED"})
                for item in res.get("changed_ecus") or []:
                    if isinstance(item, dict):
                        cbc = item.get("changes_by_class")
                        if isinstance(cbc, dict) and cbc:
                            for cls_name, cls_diff in cbc.items():
                                if isinstance(cls_diff, dict):
                                    b_list = cls_diff.get("a") or cls_diff.get("before") or cls_diff.get("removed") or []
                                    a_list = cls_diff.get("b") or cls_diff.get("after") or cls_diff.get("added") or []
                                    b_str = ", ".join(str(x) for x in b_list) if isinstance(b_list, list) else str(b_list)
                                    a_str = ", ".join(str(x) for x in a_list) if isinstance(a_list, list) else str(a_list)
                                    norm_diffs.append({
                                        "group": f"{item.get('diag_addr') or 'SVT'} {item.get('base_variant') or ''}".strip(),
                                        "key": str(cls_name),
                                        "before": b_str or "—",
                                        "after": a_str or "—",
                                    })
                        else:
                            norm_diffs.append({"group": str(item.get("diag_addr") or "SVT"), "key": str(item.get("base_variant") or item.get("ecu") or "ECU"), "before": str(item.get("before") or item.get("removed_sgbmids") or ""), "after": str(item.get("after") or item.get("added_sgbmids") or "")})
                if diff_total is None:
                    diff_total = len(norm_diffs)
            elif isinstance(res.get("fa_diff"), dict):
                fd = res["fa_diff"]
                for hk, hv in (fd.get("header_changes") or {}).items():
                    if isinstance(hv, dict):
                        norm_diffs.append({"group": "FA_HEADER", "key": str(hk), "before": str(hv.get("before", "")), "after": str(hv.get("after", ""))})
                for code_k, grp_lbl, is_add in (
                    ("added_sa", "SA", True), ("removed_sa", "SA", False),
                    ("added_e", "E-WORD", True), ("removed_e", "E-WORD", False),
                    ("added_ho", "HO-WORD", True), ("removed_ho", "HO-WORD", False),
                ):
                    for c_val in fd.get(code_k) or []:
                        if isinstance(c_val, dict):
                            code_s = str(c_val.get("code") or "")
                            name_s = str(c_val.get("name_en") or c_val.get("name") or "").strip()
                            lbl_s = f"{code_s} ({name_s})" if (code_s and name_s) else (code_s or name_s or str(c_val))
                        else:
                            lbl_s = str(c_val)
                        norm_diffs.append({"group": grp_lbl, "key": lbl_s, "before": "—" if is_add else lbl_s, "after": lbl_s if is_add else "—"})
                if diff_total is None:
                    diff_total = len(norm_diffs)
            elif isinstance(res.get("lines"), list):
                for ln in res["lines"]:
                    if isinstance(ln, dict):
                        cats = ln.get("categories")
                        cats_str = ", ".join(str(x) for x in cats) if isinstance(cats, list) else str(cats or ln.get("category") or "")
                        sgbms = ln.get("sgbmids")
                        sgbms_str = ", ".join(str(x) for x in sgbms) if isinstance(sgbms, list) else str(sgbms or "")
                        norm_diffs.append({
                            "group": str(ln.get("diag_addr") or "TAL"),
                            "key": str(ln.get("base_variant") or ln.get("category") or "line"),
                            "before": cats_str or str(ln.get("status") or ""),
                            "after": sgbms_str or cats_str,
                        })
                if diff_total is None:
                    raw_lc = res.get("line_count")
                    diff_total = int(raw_lc) if isinstance(raw_lc, int) else len(norm_diffs)
            auto_follow = {
                "type": "diff",
                "title": f"Porównanie {kw.get('mode') or 'NCD/SVT'}",
                "mode": kw.get("mode") or "",
                "diff_count": diff_total if diff_total is not None else len(norm_diffs),
                "differences": norm_diffs[:50],
                "export_path": res.get("export_path") or "",
            }
    elif t == "esys_coding_execute":
        if dry_run is False:
            phase = "CODING_LIVE"
            badge = "LIVE CODING"
            severity = "warning"
            title = _tr(f"⚡ KODOWANIE ECU NA ŻYWO ({ecu or kw.get('coding_type') or 'NCD'})", f"⚡ LIVE ECU CODING ({ecu or kw.get('coding_type') or 'NCD'})", f"⚡ LIVE-KODNING AV STYRDON ({ecu or kw.get('coding_type') or 'NCD'})")
            detail = _tr("Trwa zapis kodowania przez E-Sys — NIE wyłączaj zapłonu i NIE dotykaj kabla!", "E-Sys is writing coding. Do NOT switch off the ignition and do NOT touch the cable!", "E-Sys skriver kodning. Stäng INTE av tändningen och rör INTE kabeln!")
        else:
            phase = "CODING_SIM"
            badge = "DRY-RUN"
            title = _tr(f"Symulacja planu kodowania E-Sys ({ecu or kw.get('coding_type') or 'NCD'})", f"Simulating E-Sys coding plan ({ecu or kw.get('coding_type') or 'NCD'})", f"Simulerar E-Sys-kodningsplan ({ecu or kw.get('coding_type') or 'NCD'})")
            detail = _tr("Sprawdzanie SafetyGate i rejestracja jednorazowego plan_hash (bez zapisu).", "Checking SafetyGate and registering a one-time plan_hash (no write).", "Kontrollerar SafetyGate och registrerar en engångs-plan_hash (ingen skrivning).")
    elif t == "esys_tal_execute":
        if dry_run is False:
            phase = "FLASH_LIVE"
            badge = "LIVE FLASH"
            severity = "danger"
            title = _tr("🔥 PROGRAMOWANIE / FLASH ECU (TAL) NA ŻYWO", "🔥 LIVE ECU PROGRAMMING / FLASH (TAL)", "🔥 LIVE-PROGRAMMERING / FLASH AV STYRDON (TAL)")
            detail = _tr("Krytyczna operacja flashowania — wymagany zasilacz podtrzymujący i bezwzględny spokój na magistrali!", "Critical flash operation. A battery support unit and a completely quiet bus are required!", "Kritisk flashning. Laddaggregat och helt tyst buss krävs!")
        else:
            phase = "FLASH_SIM"
            badge = "DRY-RUN"
            title = _tr("Symulacja i weryfikacja planu flashowania TAL", "Simulating and verifying the TAL flash plan", "Simulerar och verifierar TAL-flashplanen")
            detail = _tr("Kontrola ochrony DME, napięcia, prędkości i sum kontrolnych TAL.", "Checking DME protection, voltage, speed and TAL checksums.", "Kontrollerar DME-skydd, spänning, hastighet och TAL-kontrollsummor.")
    elif t in ("esys_read_vcm", "esys_fa_edit", "esys_svt_tal_calculate", "esys_fsc_swt", "esys_ecu_advanced", "esys_secure_diagnostics"):
        phase = "CODING_LIVE" if is_live_write else "CODING_PREP"
        badge = "LIVE WRITE" if is_live_write else ("DRY-RUN" if dry_run is True else "E-SYS")
        if is_live_write:
            severity = "warning"
        labels_e = {
            "esys_read_vcm": _tr(f"Odczyt / operacja VCM ({kw.get('vcm_target') or 'FA/SVT'})", f"VCM read / operation ({kw.get('vcm_target') or 'FA/SVT'})", f"VCM-avläsning / åtgärd ({kw.get('vcm_target') or 'FA/SVT'})"),
            "esys_fa_edit": _tr("Analiza / edycja zamówienia pojazdu FA (VO)", "Analysing / editing the vehicle order FA (VO)", "Analyserar / redigerar fordonsordern FA (VO)"),
            "esys_svt_tal_calculate": _tr(f"Przetwarzanie SVT / obliczanie TAL ({kw.get('svt_action') or 'calculate'})", f"Processing SVT / calculating TAL ({kw.get('svt_action') or 'calculate'})", f"Bearbetar SVT / beräknar TAL ({kw.get('svt_action') or 'calculate'})"),
            "esys_fsc_swt": _tr(f"Obsługa certyfikatów FSC / SWT ({kw.get('action') or 'status'})", f"Handling FSC / SWT certificates ({kw.get('action') or 'status'})", f"Hanterar FSC / SWT-certifikat ({kw.get('action') or 'status'})"),
            "esys_ecu_advanced": _tr(f"Zaawansowana komenda E-Sys ({kw.get('batch_command') or 'batch'})", f"Advanced E-Sys command ({kw.get('batch_command') or 'batch'})", f"Avancerat E-Sys-kommando ({kw.get('batch_command') or 'batch'})"),
            "esys_secure_diagnostics": _tr(f"Diagnostyka Secure Feature Activation / SFA ({kw.get('action') or 'status'})", f"Secure Feature Activation / SFA diagnostics ({kw.get('action') or 'status'})", f"Diagnostik för Secure Feature Activation / SFA ({kw.get('action') or 'status'})"),
        }
        title = labels_e[t]
        idr = str(kw.get("idr_mode") or "").strip().lower()
        svt_act = str(kw.get("svt_action") or "").strip().lower()
        if t == "esys_svt_tal_calculate" and idr and svt_act not in ("describe", "edit"):
            if idr.startswith("backup"):
                title = _tr(f"Kopia zapasowa IDR ({idr})", f"IDR backup ({idr})", f"IDR-säkerhetskopia ({idr})")
            else:
                title = _tr(f"Przywracanie IDR ({idr})", f"IDR restore ({idr})", f"IDR-återställning ({idr})")
            if idr.endswith("_live") and dry_run is not False:
                badge = "DRY-RUN"
                title = {k: v + sfx for (k, v), sfx in zip(title.items(), (" — podgląd", ". Preview", ". Förhandsgranskning"))}
        detail = _tr("Operacja E-Sys / PSdZData.", "E-Sys / PSdZData operation.", "E-Sys / PSdZData-åtgärd.")
    elif t == "ediabas_live_telemetry":
        phase = "TELEMETRY"
        badge = "TELEMETRY"
        title = _tr(f"Odczyt telemetrii live EDIABAS ({kw.get('preset') or ecu or 'multi'})", f"Reading live EDIABAS telemetry ({kw.get('preset') or ecu or 'multi'})", f"Läser live-telemetri via EDIABAS ({kw.get('preset') or ecu or 'multi'})")
        detail = _tr("Zbieranie parametrów pracy sterowników (wyniki trafiają prosto do kokpitu).", "Collecting ECU operating values (results go straight to the cockpit).", "Samlar in driftvärden från styrdonen (resultaten går direkt till panelen).")
    elif t == "ediabas_run_job":
        job = str(kw.get("job") or "").strip().upper()
        phase = "SERVICE_LIVE" if is_live_write else "DIAGNOSIS"
        badge = "LIVE WRITE" if is_live_write else ("DRY-RUN" if dry_run is True else "EDIABAS")
        if is_live_write:
            severity = "warning"
        title = _tr(f"Zapytanie EDIABAS {ecu or 'ECU'}.{job or 'JOB'}", f"EDIABAS query {ecu or 'ECU'}.{job or 'JOB'}", f"EDIABAS-fråga {ecu or 'ECU'}.{job or 'JOB'}")
        detail = _tr("Bezpośrednia komunikacja diagnostyczna przez BmwIstaBridge.", "Direct diagnostic communication via BmwIstaBridge.", "Direkt diagnoskommunikation via BmwIstaBridge.")
    elif t == "ediabas_clear_faults":
        phase = "SERVICE_LIVE" if is_live_write else "DIAGNOSIS"
        badge = "CLEAR DTC" if is_live_write else "DRY-RUN"
        severity = "warning" if is_live_write else "info"
        title = _tr(f"Kasowanie pamięci błędów DTC ({ecu or 'ECU'})" if is_live_write else "Plan kasowania pamięci błędów (podgląd)", f"Clearing DTC memory ({ecu or 'ECU'})" if is_live_write else "Fault memory clear plan (preview)", f"Raderar felkodsminnet ({ecu or 'ECU'})" if is_live_write else "Plan för radering av felkodsminnet (förhandsvisning)")
        detail = _tr("Operacja chroniona przez SafetyGate i plan_hash.", "Operation protected by SafetyGate and plan_hash.", "Åtgärden skyddas av SafetyGate och plan_hash.")
    elif t in ("ediabas_sgbd_catalog", "ediabas_sgbd_inspect_deep"):
        phase = "ISTA_RESEARCH"
        badge = "SGBD"
        title = _tr(f"Inspekcja plików PRG/GRP EDIABAS ({_short_val(kw.get('sgbd') or kw.get('query') or '')})", f"Inspecting EDIABAS PRG/GRP files ({_short_val(kw.get('sgbd') or kw.get('query') or '')})", f"Granskar EDIABAS PRG/GRP-filer ({_short_val(kw.get('sgbd') or kw.get('query') or '')})")
        detail = _tr("Przegląd dostępnych jobów i parametrów SGBD offline.", "Reviewing available SGBD jobs and parameters offline.", "Granskar tillgängliga SGBD-jobb och parametrar offline.")

    # Stage & outcome overrides
    if stage == "end" and res:
        if res.get("bus_latched_unresolved"):
            severity = "danger"
            badge = "BUS LATCHED"
            title = _tr(
                f"⛔ MAGISTRALA ZABLOKOWANA: {title['pl']} — nieznany stan operacji!",
                f"⛔ BUS LATCHED: {title['en']}. Operation state unknown!",
                f"⛔ BUSS SPÄRRAD: {title['sv']}. Okänt läge för åtgärden!",
            )
            err = res.get("error")
            detail = _tr_same(str(err)) if err else _tr(
                "Magistrala została trwale zablokowana do czasu weryfikacji operatora.",
                "The bus is latched until an operator verifies it.",
                "Bussen är spärrad tills en operatör har verifierat den.",
            )
        elif res.get("blocked_by_safety") or res.get("error_code") == "ERR_SAFETY_BLOCKED":
            severity = "warning"
            badge = "SAFETY BLOCKED"
            err = res.get("error")
            why = _tr_same(_short_val(err, 160)) if err else _tr(
                "niespełnione warunki bezpieczeństwa", "safety conditions not met", "säkerhetsvillkoren är inte uppfyllda"
            )
            detail = _tr(
                f"SafetyGate zatrzymał operację: {why['pl']}",
                f"SafetyGate stopped the operation: {why['en']}",
                f"SafetyGate stoppade operationen: {why['sv']}",
            )
        elif res.get("ok") is False:
            severity = "danger"
            badge = str(res.get("error_code") or "ERROR")
            err = res.get("error")
            detail = _tr_same(_short_val(err, 180)) if err else _tr(
                "Operacja zakończyła się błędem.", "The operation ended with an error.", "Operationen avslutades med ett fel."
            )
        else:
            severity = "success" if not is_live_write else "success"
            if res.get("plan_registered") and res.get("plan_hash"):
                badge = "PLAN READY"
                ph = str(res["plan_hash"])[:12]
                detail = _tr(
                    f"Zarejestrowano plan_hash {ph}… (gotowy do zatwierdzenia).",
                    f"Registered plan_hash {ph}… (ready for approval).",
                    f"Registrerade plan_hash {ph}… (redo för godkännande).",
                )
            elif duration_ms is not None:
                detail = {k: f"{v} ({int(duration_ms)} ms)".strip() for k, v in detail.items()}

    return {
        "phase": phase,
        "badge": badge,
        "severity": severity,
        "title_pl": title["pl"],
        "detail_pl": detail["pl"],
        "title_i18n": title,
        "detail_i18n": detail,
        "target_ecu": ecu,
        "vin": vin,
        "auto_follow": auto_follow,
    }


class McpUiEventBus:
    """Thread-safe, fail-silent event bus shared between the MCP server and the Zero-Write Cockpit UI."""

    def __init__(self, audit_dir: Path, *, cooldown_s: float = 12.0) -> None:
        self.audit_dir = Path(audit_dir)
        self.events_file = self.audit_dir / "mcp_live_events.jsonl"
        self.state_file = self.audit_dir / "ai_live_state.json"
        self.cooldown_s = float(cooldown_s)
        self._lock = threading.RLock()
        self._inflight: dict[str, dict[str, Any]] = {}
        self._tool_call_count = 0
        self._last_auto_follow: dict[str, Any] | None = None
        self._last_health_snapshot: dict[str, Any] | None = None
        self._last_health_attempt: dict[str, Any] | None = None
        self._last_telemetry_snapshot: dict[str, Any] | None = None
        self._pending_plan_hash_prefix = ""
        self._pending_plan_until = 0.0
        self._pending_plan_tool = ""
        self._cooldown_until = 0.0

    def _ensure_dir(self) -> None:
        self.audit_dir.mkdir(parents=True, exist_ok=True)

    @staticmethod
    def _sanitize_json_strict(obj: Any) -> Any:
        import math as _math
        if isinstance(obj, float):
            return obj if _math.isfinite(obj) else None
        if isinstance(obj, str):
            if any(0xD800 <= ord(ch) <= 0xDFFF for ch in obj):
                return obj.encode("utf-8", errors="replace").decode("utf-8")
            return obj
        if isinstance(obj, dict):
            return {k: McpUiEventBus._sanitize_json_strict(v) for k, v in obj.items()}
        if isinstance(obj, (list, tuple)):
            return [McpUiEventBus._sanitize_json_strict(v) for v in obj]
        return obj

    @staticmethod
    def _is_pid_alive(pid_str: str) -> bool:
        try:
            pid = int(pid_str)
            if pid <= 0:
                return False
            if pid == os.getpid():
                return True
        except (TypeError, ValueError):
            return False
        if os.name == "nt":
            try:
                import ctypes as _ct
                k32 = _ct.WinDLL("kernel32", use_last_error=True)
                k32.OpenProcess.argtypes = [_ct.c_uint32, _ct.c_int, _ct.c_uint32]
                k32.OpenProcess.restype = _ct.c_void_p
                k32.GetExitCodeProcess.argtypes = [_ct.c_void_p, _ct.POINTER(_ct.c_uint32)]
                k32.GetExitCodeProcess.restype = _ct.c_int
                k32.CloseHandle.argtypes = [_ct.c_void_p]
                k32.CloseHandle.restype = _ct.c_int
                h = k32.OpenProcess(0x1000, 0, pid)  # PROCESS_QUERY_LIMITED_INFORMATION
                if not h:
                    # ERROR_ACCESS_DENIED (5) means process exists under another elevation; treat as alive
                    return _ct.get_last_error() == 5
                try:
                    code = _ct.c_uint32(0)
                    if k32.GetExitCodeProcess(h, _ct.byref(code)):
                        return code.value == 259  # STILL_ACTIVE
                    return True
                finally:
                    k32.CloseHandle(h)
            except Exception:
                return True
        try:
            os.kill(pid, 0)
            return True
        except ProcessLookupError:
            return False
        except PermissionError:
            return True
        except OSError:
            return False

    @staticmethod
    def _replace_with_retry(src: Path, dst: Path) -> None:
        last_err: OSError | None = None
        try:
            for attempt in range(5):
                try:
                    os.replace(src, dst)
                    return
                except PermissionError as exc:
                    last_err = exc
                    time.sleep(0.01 * (attempt + 1))
            if last_err is not None:
                raise last_err
        finally:
            try:
                if src.exists():
                    src.unlink(missing_ok=True)
            except OSError:
                pass

    def _append_jsonl(self, rec: dict[str, Any]) -> None:
        self._ensure_dir()
        safe_rec = self._sanitize_json_strict(rec)
        line = json.dumps(safe_rec, ensure_ascii=False, allow_nan=False, default=str) + "\n"
        with self._state_file_lock():
            with self.events_file.open("a", encoding="utf-8") as fh:
                fh.write(line)
            try:
                if self.events_file.stat().st_size > _MAX_LOG_BYTES:
                    lines = self.events_file.read_text(encoding="utf-8", errors="replace").splitlines()
                    trimmed = "\n".join(lines[-_KEEP_TAIL_LINES:]) + "\n"
                    tmp = self.events_file.with_suffix(f".{os.getpid()}.{threading.get_ident()}.jsonl.tmp")
                    tmp.write_text(trimmed, encoding="utf-8")
                    self._replace_with_retry(tmp, self.events_file)
            except Exception:
                pass

    @classmethod
    def _build_health_snapshot(cls, report: dict[str, Any], *, tool_name: str, now: float, vin_fallback: str = "") -> dict[str, Any]:
        snap_dtcs = cls._extract_snapshot_dtcs(report)
        all_ecus = report.get("ecus") or []
        if not isinstance(all_ecus, list):
            all_ecus = []
        fault_ecu_ids = sorted({
            str(d.get("sgbd") or d.get("ecu") or d.get("group") or "").strip().upper()
            for d in snap_dtcs
            if isinstance(d, dict) and str(d.get("sgbd") or d.get("ecu") or d.get("group") or "").strip()
        })
        return {
            "ts": now,
            "tool": tool_name,
            "vin": report.get("vin") or vin_fallback or "",
            "voltage_v": report.get("voltage_v"),
            "rpm": report.get("rpm"),
            "historical": False,
            "total_dtcs": len(snap_dtcs),
            "total_ecus": len(all_ecus),
            "dtcs_truncated": len(snap_dtcs) > 60,
            "ecus_truncated": len(all_ecus) > 60,
            "fault_ecu_ids": fault_ecu_ids,
            "dtcs": snap_dtcs[:60],
            "ecus": all_ecus[:60],
            "export_path": report.get("export_json_path") or report.get("export_md_path") or report.get("export_path") or "",
        }

    def _record_health_unlocked(
        self,
        report: dict[str, Any],
        *,
        tool_name: str,
        now: float,
        vin_fallback: str = "",
        fail_vin_fallback: str = "",
        respect_truncated: bool = False,
    ) -> None:
        """Single Source of Truth for updating `_last_health_attempt` and `_last_health_snapshot` under `self._lock`."""
        self._last_health_attempt = {
            "ts": now,
            "tool": tool_name,
            "ok": bool(report.get("ok")),
            "vin": report.get("vin") or vin_fallback or "",
            "error": str(report.get("error") or report.get("error_code") or ""),
        }
        if report.get("ok"):
            if not (respect_truncated and report.get("truncated")):
                self._last_health_snapshot = self._build_health_snapshot(
                    report,
                    tool_name=tool_name,
                    now=now,
                    vin_fallback=vin_fallback,
                )
        elif self._last_health_snapshot is not None:
            snap_vin = str(self._last_health_snapshot.get("vin") or "").strip().upper()
            fail_vin = str(report.get("vin") or fail_vin_fallback or vin_fallback or "").strip().upper()
            if (not snap_vin) or (not fail_vin) or (snap_vin == fail_vin):
                self._last_health_snapshot = {
                    **self._last_health_snapshot,
                    "historical": True,
                    "superseded_by_failed_attempt_ts": now,
                }

    def _build_live_state_payload(
        self,
        *,
        ai_active: bool,
        ai_live_bus_active: bool,
        ai_active_until: float,
        current_tool: str,
        narr: dict[str, Any],
        now: float,
    ) -> dict[str, Any]:
        """Single Source of Truth for the persisted live-state JSON payload written on tool start/end."""
        pending_active = now < self._pending_plan_until
        return {
            "ai_active": ai_active,
            "ai_live_bus_active": ai_live_bus_active,
            "ai_active_until": ai_active_until,
            "current_tool": current_tool,
            "current_phase": narr["phase"],
            "badge": narr["badge"],
            "severity": narr["severity"],
            "narration_pl": narr["title_pl"],
            "detail_pl": narr["detail_pl"],
            "narration_i18n": narr["title_i18n"],
            "detail_i18n": narr["detail_i18n"],
            "target_ecu": narr["target_ecu"],
            "vin": narr["vin"],
            "inflight_count": len(self._inflight),
            "tool_call_count": self._tool_call_count,
            "pending_plan_hash_prefix": self._pending_plan_hash_prefix if pending_active else "",
            "pending_plan_until": self._pending_plan_until if pending_active else 0.0,
            "pending_plan_tool": self._pending_plan_tool if pending_active else "",
            "last_auto_follow": self._last_auto_follow,
            "last_health_snapshot": self._last_health_snapshot,
            "last_health_attempt": self._last_health_attempt,
            "last_telemetry_snapshot": self._last_telemetry_snapshot,
            "last_event_ts": now,
            "mcp_pid": os.getpid(),
        }

    def record_health_snapshot(self, report: dict[str, Any], *, tool_name: str = "vehicle_health_report") -> None:
        """Records full untruncated health/audit snapshot before MCP json_bounded truncation (#57, #142, #143)."""
        if not isinstance(report, dict):
            return
        now = time.time()
        with self._lock:
            self._record_health_unlocked(report, tool_name=tool_name, now=now)

    @staticmethod
    def _extract_snapshot_dtcs(parsed: dict[str, Any]) -> list[dict[str, Any]]:
        raw = parsed.get("faults_summary") or parsed.get("dtcs")
        if isinstance(raw, list):
            return raw
        by_ecu = parsed.get("dtc_codes_by_ecu")
        if isinstance(by_ecu, dict):
            flat: list[dict[str, Any]] = []
            for ecu_k, codes in by_ecu.items():
                if isinstance(codes, list):
                    for c in codes:
                        flat.append({"sgbd": str(ecu_k), "fault_hex": str(c)})
            return flat
        return []

    @contextmanager
    def _state_file_lock(self) -> Any:
        lock_path = self.state_file.with_suffix(".lock")
        lock_path.parent.mkdir(parents=True, exist_ok=True)
        fh = lock_path.open("a+b")
        try:
            if os.name == "nt":
                import msvcrt
                fh.seek(0, os.SEEK_END)
                if fh.tell() == 0:
                    try:
                        fh.write(b"\x00")
                        fh.flush()
                    except OSError:
                        pass
                fh.seek(0)
                msvcrt.locking(fh.fileno(), msvcrt.LK_LOCK, 1)
            else:
                import fcntl
                getattr(fcntl, "flock")(fh.fileno(), getattr(fcntl, "LOCK_EX"))
            yield
        finally:
            try:
                if os.name == "nt":
                    import msvcrt
                    fh.seek(0)
                    msvcrt.locking(fh.fileno(), msvcrt.LK_UNLCK, 1)
                else:
                    import fcntl
                    getattr(fcntl, "flock")(fh.fileno(), getattr(fcntl, "LOCK_UN"))
            except Exception:
                pass
            fh.close()

    def _write_state(self, state: dict[str, Any], *, increment_count: bool = False) -> None:
        self._ensure_dir()
        with self._state_file_lock():
            now = time.time()
            my_pid = str(os.getpid())
            existing: dict[str, Any] = {}
            try:
                if self.state_file.is_file():
                    loaded = json.loads(self.state_file.read_text(encoding="utf-8", errors="replace"))
                    if isinstance(loaded, dict):
                        existing = loaded
            except Exception:
                existing = {}

            # Merge per-PID active operations so one MCP process finishing never hides another MCP's active op (#53, #186)
            raw_by_pid = existing.get("active_by_pid")
            active_by_pid: dict[str, dict[str, Any]] = dict(raw_by_pid) if isinstance(raw_by_pid, dict) else {}
            # Prune stale entries (> 10 min old) OR dead OS PIDs from crashed MCP processes
            for pid_k in list(active_by_pid.keys()):
                ent = active_by_pid.get(pid_k)
                if (
                    not isinstance(ent, dict)
                    or (now - float(ent.get("ts") or 0.0)) > 600.0
                    or (pid_k != my_pid and not self._is_pid_alive(pid_k))
                ):
                    active_by_pid.pop(pid_k, None)
            if state.get("ai_active"):
                active_by_pid[my_pid] = {
                    "ai_active": True,
                    "ai_live_bus_active": bool(state.get("ai_live_bus_active")),
                    "inflight_count": int(state.get("inflight_count") or 1),
                    "current_tool": str(state.get("current_tool") or ""),
                    "ts": now,
                }
            else:
                active_by_pid.pop(my_pid, None)

            merged = dict(state)
            # Preserve prior persisted snapshots and monotonic tool_call_count when a new observer starts (#331)
            for keep_k in ("last_auto_follow", "last_health_snapshot", "last_health_attempt", "last_telemetry_snapshot"):
                if merged.get(keep_k) is None and existing.get(keep_k) is not None:
                    merged[keep_k] = existing[keep_k]
            prev_cnt = int(existing.get("tool_call_count") or 0)
            cur_cnt = int(merged.get("tool_call_count") or 0)
            if prev_cnt >= cur_cnt:
                merged["tool_call_count"] = prev_cnt + (1 if increment_count else 0)
            merged["active_by_pid"] = active_by_pid
            if active_by_pid:
                merged["ai_active"] = True
                merged["ai_live_bus_active"] = any(bool(v.get("ai_live_bus_active")) for v in active_by_pid.values())
                merged["inflight_count"] = sum(int(v.get("inflight_count") or 0) for v in active_by_pid.values())
                if my_pid not in active_by_pid:
                    other = next(iter(active_by_pid.values()))
                    merged["current_tool"] = other.get("current_tool") or merged.get("current_tool") or ""

            safe_merged = self._sanitize_json_strict(merged)
            tmp = self.state_file.with_suffix(f".{os.getpid()}.{threading.get_ident()}.tmp")
            tmp.write_text(json.dumps(safe_merged, ensure_ascii=False, indent=2, allow_nan=False, default=str), encoding="utf-8")
            self._replace_with_retry(tmp, self.state_file)

    def on_tool_start(self, tool_name: str, kwargs: dict[str, Any]) -> str:
        call_id = uuid.uuid4().hex[:12]
        now = time.time()
        try:
            narr = narrate_mcp_event(tool_name, kwargs, stage="start")
            is_live_bus = tool_name in LIVE_BUS_TOOLS
            with self._lock:
                self._inflight[call_id] = {
                    "tool": tool_name,
                    "ts_start": now,
                    "ts_mono_start": time.monotonic(),
                    "is_live_bus": is_live_bus,
                    "kwargs_preview": _sanitize_kwargs_preview(kwargs),
                }
                rec = {
                    "id": call_id,
                    "ts": now,
                    "stage": "start",
                    "tool": tool_name,
                    "is_live_bus": is_live_bus,
                    "kwargs": _sanitize_kwargs_preview(kwargs),
                    **{k: v for k, v in narr.items() if k != "auto_follow"},
                }
                try:
                    self._append_jsonl(rec)
                except Exception:
                    pass
                if narr.get("auto_follow"):
                    self._last_auto_follow = {"ts": now, **narr["auto_follow"]}
                live_inflight = any(x.get("is_live_bus") for x in self._inflight.values())
                if is_live_bus or live_inflight:
                    self._cooldown_until = max(self._cooldown_until, now + self.cooldown_s)
                self._write_state(
                    self._build_live_state_payload(
                        ai_active=True,
                        ai_live_bus_active=live_inflight,
                        ai_active_until=max(self._cooldown_until, now + 3.0),
                        current_tool=tool_name,
                        narr=narr,
                        now=now,
                    )
                )
        except Exception:
            pass
        return call_id

    def on_tool_end(self, call_id: str, tool_name: str, kwargs: dict[str, Any], raw_result: Any) -> None:
        now = time.time()
        try:
            parsed: dict[str, Any] = {}
            if isinstance(raw_result, dict):
                parsed = raw_result
            elif isinstance(raw_result, str) and raw_result.lstrip().startswith("{"):
                try:
                    tmp_p = json.loads(raw_result)
                    if isinstance(tmp_p, dict):
                        parsed = tmp_p
                except Exception:
                    parsed = {}

            with self._lock:
                meta = self._inflight.pop(call_id, None)
                if meta and "ts_mono_start" in meta:
                    dur_ms = max(0.0, (time.monotonic() - float(meta["ts_mono_start"])) * 1000.0)
                elif meta:
                    dur_ms = max(0.0, (now - float(meta["ts_start"])) * 1000.0)
                else:
                    dur_ms = None
                self._tool_call_count += 1

                narr = narrate_mcp_event(tool_name, kwargs, stage="end", result=parsed, duration_ms=dur_ms)
                is_live_bus = tool_name in LIVE_BUS_TOOLS

                # Track pending plan_hash (engages Coding/Flash Shield in UI; honor full TTL & match plan_hash on clear, #48)
                if parsed.get("plan_registered") and parsed.get("plan_hash"):
                    ttl = float(parsed.get("plan_ttl_seconds") or 180.0)
                    self._pending_plan_hash_prefix = str(parsed["plan_hash"])[:12]
                    self._pending_plan_until = now + max(ttl, 30.0)
                    self._pending_plan_tool = tool_name
                elif kwargs.get("dry_run") is False and kwargs.get("confirm_plan_hash"):
                    submitted_h = str(kwargs.get("confirm_plan_hash") or "").strip()
                    matches_pending = bool(
                        self._pending_plan_hash_prefix
                        and submitted_h.startswith(self._pending_plan_hash_prefix)
                    )
                    if matches_pending and (parsed.get("ok") is True or not parsed.get("blocked_by_safety")):
                        self._pending_plan_hash_prefix = ""
                        self._pending_plan_until = 0.0
                        self._pending_plan_tool = ""

                if narr.get("auto_follow"):
                    self._last_auto_follow = {"ts": now, **narr["auto_follow"]}

                # Piggyback health / telemetry snapshots so UI updates with ZERO extra bus traffic!
                # Do NOT overwrite a full untruncated snapshot with a truncated json_bounded summary (#57),
                # preserve full counts/fault_ecu_ids before slicing (#143), and track failed attempts (#142).
                if tool_name in ("vehicle_health_report", "vehicle_pre_purchase_audit"):
                    self._record_health_unlocked(
                        parsed,
                        tool_name=tool_name,
                        now=now,
                        vin_fallback=str(kwargs.get("vin") or ""),
                        fail_vin_fallback=str(kwargs.get("vin") or kwargs.get("vin_hint") or ""),
                        respect_truncated=True,
                    )
                if tool_name == "ediabas_live_telemetry" and (parsed.get("latest_sample") is not None or parsed.get("data")):
                    latest_sample = parsed.get("latest_sample")
                    if latest_sample is None and isinstance(parsed.get("data"), list) and parsed["data"]:
                        latest_sample = parsed["data"][-1]
                    self._last_telemetry_snapshot = {
                        "ts": now,
                        "preset": parsed.get("preset") or "",
                        "sgbd": parsed.get("sgbd") or "",
                        "latest": latest_sample,
                    }

                rec = {
                    "id": call_id,
                    "ts": now,
                    "stage": "end",
                    "tool": tool_name,
                    "ok": parsed.get("ok") if "ok" in parsed else True,
                    "error_code": parsed.get("error_code") or "",
                    "blocked_by_safety": bool(parsed.get("blocked_by_safety")),
                    "plan_registered": bool(parsed.get("plan_registered")),
                    "duration_ms": round(dur_ms, 1) if dur_ms is not None else None,
                    "is_live_bus": is_live_bus,
                    **{k: v for k, v in narr.items() if k != "auto_follow"},
                }
                try:
                    self._append_jsonl(rec)
                except Exception:
                    pass

                still_inflight = bool(self._inflight)
                live_inflight = any(x.get("is_live_bus") for x in self._inflight.values())
                # If another call is still running, report THAT tool as current_tool instead of the finished one (#329)
                eff_current_tool = (
                    str(next(iter(self._inflight.values())).get("tool") or tool_name)
                    if still_inflight
                    else tool_name
                )
                if is_live_bus or live_inflight:
                    self._cooldown_until = max(self._cooldown_until, now + self.cooldown_s)
                cooldown_until = self._cooldown_until if self._cooldown_until > now else 0.0
                self._write_state(
                    self._build_live_state_payload(
                        ai_active=still_inflight,
                        ai_live_bus_active=live_inflight,
                        ai_active_until=cooldown_until,
                        current_tool=eff_current_tool,
                        narr=narr,
                        now=now,
                    ),
                    increment_count=True,
                )
        except Exception:
            pass

    def read_live_state(self) -> dict[str, Any]:
        default_state: dict[str, Any] = {
            "ai_active": False,
            "ai_live_bus_active": False,
            "ai_active_until": 0.0,
            "current_tool": "",
            "current_phase": "IDLE",
            "badge": "STANDBY",
            "severity": "info",
            "narration_pl": "Gotowy — AI w trybie czuwania (oczekiwanie na polecenie MCP)",
            "detail_pl": "Kokpit nasłuchuje strumienia MCP w trybie pasywnym Zero-Write.",
            "narration_i18n": _tr(
                "Gotowy — AI w trybie czuwania (oczekiwanie na polecenie MCP)",
                "Ready. AI on standby, waiting for an MCP command.",
                "Redo. AI är i viloläge och väntar på ett MCP-kommando.",
            ),
            "detail_i18n": _tr(
                "Kokpit nasłuchuje strumienia MCP w trybie pasywnym Zero-Write.",
                "The cockpit listens to the MCP stream in passive Zero-Write mode.",
                "Panelen lyssnar på MCP-strömmen i passivt läge (Zero-Write).",
            ),
            "target_ecu": "",
            "vin": "",
            "inflight_count": 0,
            "tool_call_count": 0,
            "pending_plan_hash_prefix": "",
            "pending_plan_until": 0.0,
            "pending_plan_tool": "",
            "last_auto_follow": None,
            "last_health_snapshot": None,
            "last_health_attempt": None,
            "last_telemetry_snapshot": None,
            "last_event_ts": 0.0,
        }
        try:
            if self.state_file.exists():
                data = json.loads(self.state_file.read_text(encoding="utf-8"))
                if isinstance(data, dict):
                    merged = {**default_state, **data}
                    # State written before *_i18n existed: drop the standby
                    # translations so the UI falls back to the persisted *_pl text.
                    for _k in ("narration", "detail"):
                        if f"{_k}_pl" in data and f"{_k}_i18n" not in data:
                            merged.pop(f"{_k}_i18n", None)
                    now = time.time()
                    # Expire stale ai_active after 600s OR when all tracked active_by_pid processes are dead (#332)
                    raw_abp = merged.get("active_by_pid")
                    if isinstance(raw_abp, dict) and raw_abp:
                        live_abp = {
                            pk: ev for pk, ev in raw_abp.items()
                            if isinstance(ev, dict)
                            and (now - float(ev.get("ts") or 0.0)) <= 600.0
                            and self._is_pid_alive(str(pk))
                        }
                        merged["active_by_pid"] = live_abp
                        if not live_abp:
                            merged["ai_active"] = False
                            merged["ai_live_bus_active"] = False
                            merged["inflight_count"] = 0
                            merged["current_tool"] = ""
                        elif len(live_abp) < len(raw_abp):
                            # Recompute aggregate flags when a subset of tracked PIDs died
                            merged["ai_active"] = True
                            merged["ai_live_bus_active"] = any(
                                bool(ev.get("is_live_bus")) for ev in live_abp.values()
                            )
                            merged["inflight_count"] = sum(
                                max(1, int(ev.get("inflight_count") or 1)) for ev in live_abp.values()
                            )
                            newest_ev = max(live_abp.values(), key=lambda ev: float(ev.get("ts") or 0.0))
                            merged["current_tool"] = str(newest_ev.get("tool") or merged.get("current_tool") or "")
                    elif merged.get("ai_active") and (now - float(merged.get("last_event_ts") or 0.0)) > 600.0:
                        merged["ai_active"] = False
                        merged["ai_live_bus_active"] = False
                        merged["inflight_count"] = 0
                    if float(merged.get("pending_plan_until") or 0.0) <= now:
                        merged["pending_plan_hash_prefix"] = ""
                        merged["pending_plan_until"] = 0.0
                        merged["pending_plan_tool"] = ""
                    return merged
        except Exception:
            pass
        return default_state

    def read_recent_events(self, limit: int = 80) -> list[dict[str, Any]]:
        cap = max(1, min(int(limit), 300))
        try:
            if not self.events_file.exists():
                return []
            lines = self.events_file.read_text(encoding="utf-8", errors="replace").splitlines()
            out: list[dict[str, Any]] = []
            for ln in reversed(lines):
                ln = ln.strip()
                if not ln:
                    continue
                try:
                    obj = json.loads(ln)
                    if isinstance(obj, dict):
                        out.append(obj)
                        if len(out) >= cap:
                            break
                except Exception:
                    continue
            return out
        except Exception:
            return []


def check_ai_priority_shield(
    cfg: BridgeConfig,
    arbiter: VehicleBusArbiter,
    event_bus: McpUiEventBus,
    *,
    arbiter_status: dict[str, Any] | None = None,
    live_state: dict[str, Any] | None = None,
) -> dict[str, Any]:
    """Determines whether UI Read-Only Live Telemetry may poll EDIABAS without interfering with AI or vehicle safety."""
    now = time.time()
    arb_st = arbiter_status if isinstance(arbiter_status, dict) else arbiter.status(check_external=True)
    ai_st = live_state if isinstance(live_state, dict) else event_bus.read_live_state()
    if "external_bus_state" not in arb_st:
        try:
            ext_fresh = arbiter.external_bus_state()
            arb_st = {**arb_st, "external_bus_state": ext_fresh}
        except Exception:
            arb_st = {**arb_st, "external_bus_state": {"state": "unknown", "processes": [], "error": "external_bus_state failed"}}

    unres = arb_st.get("unresolved_operation") or arbiter.get_unresolved_operation()
    corrupt_err = str(arb_st.get("state_corrupt_error") or "").strip()
    if (isinstance(unres, dict) and unres.get("active")) or corrupt_err:
        return {
            "live_polling_allowed": False,
            "shield_state": "UNRESOLVED_LATCH",
            "reason_pl": "Magistrala zablokowana (stan UNKNOWN lub uszkodzony plik stanu szyny) — odczyt live zablokowany do czasu weryfikacji.",
            "reason_i18n": _tr("Magistrala zablokowana (stan UNKNOWN lub uszkodzony plik stanu szyny) — odczyt live zablokowany do czasu weryfikacji.", "Bus latched (state UNKNOWN or corrupt bus state file). Live reading blocked until verified.", "Bussen är spärrad (läge UNKNOWN eller skadad bussstatusfil). Live-avläsning blockerad tills den verifierats."),
            "cooldown_remaining_s": 0.0,
        }

    ext = arb_st.get("external_bus_state")
    if isinstance(ext, dict) and str(ext.get("state") or "").strip().lower() != "clear":
        procs_list = ", ".join(ext.get("processes") or [])
        if not procs_list and str(ext.get("state") or "").strip().lower() == "unknown":
            unk_pl = "Nie można zweryfikować procesów zewnętrznych narzędzi BMW — UI wstrzymało polling."
            return {
                "live_polling_allowed": False,
                "shield_state": "EXTERNAL_BMW_TOOL",
                "reason_pl": unk_pl,
                "reason_i18n": _tr(unk_pl, "Could not verify external BMW tool processes. The UI paused polling.", "Kunde inte kontrollera externa BMW-verktyg. Panelen pausade avläsningen."),
                "cooldown_remaining_s": 0.0,
            }
        procs = procs_list or "zewnętrzne narzędzie BMW"
        procs_en = procs_list or "external BMW tool"
        procs_sv = procs_list or "externt BMW-verktyg"
        return {
            "live_polling_allowed": False,
            "shield_state": "EXTERNAL_BMW_TOOL",
            "reason_pl": f"Wykryto aktywny proces zewnętrzny ({procs}) — UI wstrzymało polling.",
            "reason_i18n": _tr(f"Wykryto aktywny proces zewnętrzny ({procs}) — UI wstrzymało polling.", f"Active external process detected ({procs_en}). The UI paused polling.", f"Aktiv extern process upptäckt ({procs_sv}). Panelen pausade avläsningen."),
            "cooldown_remaining_s": 0.0,
        }

    owner_str = str(arb_st.get("owner") or "").strip()
    is_locked = bool(arb_st.get("locked")) or (bool(owner_str) and owner_str.lower() != "none")
    if is_locked or arb_st.get("esys_server_connection_open"):
        holder = (owner_str if owner_str.lower() != "none" else "") or "esys_server"
        return {
            "live_polling_allowed": False,
            "shield_state": "BUS_LOCKED",
            "reason_pl": f"Magistrala zajęta przez {holder} — UI automatycznie ustępuje pierwszeństwa.",
            "reason_i18n": _tr(f"Magistrala zajęta przez {holder} — UI automatycznie ustępuje pierwszeństwa.", f"Bus held by {holder}. The UI yields automatically.", f"Bussen används av {holder}. Panelen backar automatiskt."),
            "cooldown_remaining_s": 0.0,
        }

    if ai_st.get("pending_plan_hash_prefix") and float(ai_st.get("pending_plan_until") or 0.0) > now:
        rem = round(float(ai_st["pending_plan_until"]) - now, 1)
        return {
            "live_polling_allowed": False,
            "shield_state": "PLAN_PENDING",
            "reason_pl": f"Tarcza Kodowania/Flash: AI zarejestrowało plan ({ai_st.get('pending_plan_tool') or 'mutacja'}, hash {ai_st['pending_plan_hash_prefix']}…) — polling wstrzymany.",
            "reason_i18n": _tr(f"Tarcza Kodowania/Flash: AI zarejestrowało plan ({ai_st.get('pending_plan_tool') or 'mutacja'}, hash {ai_st['pending_plan_hash_prefix']}…) — polling wstrzymany.", f"Coding/flash shield: AI registered a plan ({ai_st.get('pending_plan_tool') or 'change'}, hash {ai_st['pending_plan_hash_prefix']}…). Polling paused.", f"Kodnings-/flashskydd: AI registrerade en plan ({ai_st.get('pending_plan_tool') or 'ändring'}, hash {ai_st['pending_plan_hash_prefix']}…). Avläsningen pausad."),
            "cooldown_remaining_s": rem,
        }

    if ai_st.get("ai_live_bus_active") or ai_st.get("ai_active"):
        return {
            "live_polling_allowed": False,
            "shield_state": "AI_ACTIVE",
            "reason_pl": f"AI aktywnie wykonuje operację ({ai_st.get('current_tool') or 'MCP'}) — polling live wstrzymany.",
            "reason_i18n": _tr(f"AI aktywnie wykonuje operację ({ai_st.get('current_tool') or 'MCP'}) — polling live wstrzymany.", f"AI is running an operation ({ai_st.get('current_tool') or 'MCP'}). Live polling paused.", f"AI kör en åtgärd ({ai_st.get('current_tool') or 'MCP'}). Live-avläsningen pausad."),
            "cooldown_remaining_s": 0.0,
        }

    until = float(ai_st.get("ai_active_until") or 0.0)
    if until > now:
        rem = round(until - now, 1)
        return {
            "live_polling_allowed": False,
            "shield_state": "AI_COOLDOWN",
            "reason_pl": f"Okno ochronne po operacji AI ({rem:.1f} s) — automatyczny powrót po wyciszeniu.",
            "reason_i18n": _tr(f"Okno ochronne po operacji AI ({rem:.1f} s) — automatyczny powrót po wyciszeniu.", f"Protection window after AI operation ({rem:.1f} s). Resumes automatically once quiet.", f"Skyddsfönster efter AI-åtgärd ({rem:.1f} s). Återupptas automatiskt när det är tyst."),
            "cooldown_remaining_s": rem,
        }

    return {
        "live_polling_allowed": True,
        "shield_state": "CLEAR",
        "reason_pl": "Magistrala wolna — odczyt Live Gauges (Read-Only) dozwolony.",
        "reason_i18n": _tr(
            "Magistrala wolna — odczyt Live Gauges (Read-Only) dozwolony.",
            "Bus free. Live gauge reading (read-only) allowed.",
            "Bussen är ledig. Live-avläsning (endast läsning) tillåten.",
        ),
        "cooldown_remaining_s": 0.0,
    }
