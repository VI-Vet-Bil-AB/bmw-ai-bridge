<div align="center">

<p align="right"><a href="README.md">English</a> | <a href="README.pl.md">Polski</a> | <strong>Svenska</strong></p>

# BMW AI Bridge (`bmw-ai-bridge`)

### Inbyggd AI-MCP-server för BMW E-Sys, PSdZData, ISTA+ och EDIABAS (Tool32)

Anslut **Claude Desktop, Cursor, Codex, Antigravity** eller valfri **Model Context Protocol (MCP)**-klient direkt till dina lokala BMW-program för diagnos, kodning och programmering på Windows x64, med **flera lager av fail-closed-skydd** och en **Zero-Write Web UI-cockpit**.

[![Platform](https://img.shields.io/badge/Plattform-Windows%20x64-0078D6?style=flat-square&logo=windows)](#krav)
[![Python](https://img.shields.io/badge/Python-3.11%2B-3776AB?style=flat-square&logo=python&logoColor=white)](#krav)
[![Java](https://img.shields.io/badge/PSdZ--worker-Java%2011-ED8B00?style=flat-square&logo=openjdk&logoColor=white)](#arkitektur)
[![.NET](https://img.shields.io/badge/ISTA--worker-.NET%204.8%20x64-512BD4?style=flat-square&logo=dotnet&logoColor=white)](#arkitektur)
[![MCP Tools](https://img.shields.io/badge/MCP-40%20verktyg%20%7C%2010%20resurser%20%7C%206%20promptar-10B981?style=flat-square)](#funktionsmatris)
[![Live HIL](https://img.shields.io/badge/Testad%20p%C3%A5%20riktig%20bil-BMW%20F48%20(ENET)-0EA5E9?style=flat-square)](#funktionsmatris)
[![UI Cockpit](https://img.shields.io/badge/Web%20UI-Zero--Write%20(PL%20%2F%20EN%20%2F%20SV)-6366F1?style=flat-square)](#zero-write-web-ui-cockpit)
[![License](https://img.shields.io/badge/Licens-PolyForm%20Noncommercial%201.0.0-F59E0B?style=flat-square)](LICENSE)

[Funktionsmatris](#funktionsmatris) • [Arkitektur](#arkitektur) • [Säkerhetsmodell](#så-fungerar-säkerheten) • [Snabbinstallation](#snabbinstallation-ett-kommando) • [Fordon som stöds](#fordon-som-stöds-och-förinställningar) • [Färdplan](ROADMAP.md) • [Dokumentation](#dokumentation)

</div>

---

> [!NOTE]
> **Om det här repot:**
> Det här är Vi Vet Bil AB:s förvaltade kopia av [`PolcioHubi/bmw-ai-bridge`](https://github.com/PolcioHubi/bmw-ai-bridge). Den används för intern diagnos och kodning i verkstaden med upphovspersonens skriftliga tillstånd. Upphovsperson och licensgivare är oförändrade (se [Licens](#licens)). Ändringar som gjorts här är bland annat svenskt gränssnitt och README, färgteman i cockpiten, att saknade säkerhetsvärden visas som `–` i stället för ett värde som ser säkert ut, ett CI-jobb för säkerhetsinvarianterna och instruktioner för bidragsgivare och AI-agenter. Planerat arbete finns i [`ROADMAP.md`](ROADMAP.md).

> [!IMPORTANT]
> **Fristående BMW-verkstäder och kommersiell användning:**
> `bmw-ai-bridge` är licensierad under **PolyForm Noncommercial 1.0.0** (fri för privat bruk och utbildning). **Driver du en fristående verkstad?** [Öppna ett GitHub Issue](https://github.com/PolcioHubi/bmw-ai-bridge/issues/new) med verkstadens namn, så ger jag gärna **kostnadsfritt skriftligt tillstånd** till intern diagnos och kodning på kunders bilar i verkstaden (det är fortfarande förbjudet att sälja eller sublicensiera själva programvaran eller erbjuda den som betald SaaS).

> [!TIP]
> **Verifierad på riktig bil (BMW F48 X1 xDrive28i, ENET / BN2020):**
> Testad live på en riktig BMW F48 för **diagnos med endast läsning, live-telemetri, säkerhetskopiering av VCM/SVT/NCD via E-Sys/PSdZ, testplaner från ISTA-databasen, FDL-patchning och signering samt SafetyGate-spärrar**:
> - **Verifierat live på bil:** `bridge_doctor`, `vehicle_discover_enet`, `vehicle_connect`, `ista_vin_decode`, `vehicle_health_report` (`19/19` styrdon `complete`), `ediabas_live_telemetry` (alla 5 förinställningar, `54/54` avläsningar OK), `vehicle_pre_purchase_audit`, `esys_read_vcm` (Java 11 PSdZ: VIN, I-Step, FA, SVT för `20/20` styrdon), `vehicle_snapshot_backup` (`full_backup=True`, SHA-256-verifierad, **22× `.ncd`** + FA/SVT/FP/FSC/I-Step/DTC), `esys_cafd_inspect_search` (`inspect` + `ncd_to_fdl`), `esys_fdl_patch_ncd` (CPS + BTLD-signering), `esys_coding_plan_diff`, `esys_svt_tal_calculate`, `esys_coding_execute` (`dry_run=True` + live SafetyGate-skydd `< 12.2 V`), `ista_calculate_test_plan` och Zero-Write Web UI-cockpiten.
> - **Nästa steg:** Live-skrivning till styrdon (`esys_coding_execute(dry_run=False)`) med extern batteriladdare eller spänningsaggregat ansluten. Stöter du på specialfall med andra chassin eller styrdon, [öppna ett GitHub Issue](https://github.com/VI-Vet-Bil-AB/bmw-ai-bridge/issues) och beskriv hur felet återskapas med syntetiska data. Bifoga inte loggar eller identifierare från kunders bilar.

> [!NOTE]
> **Om kodstrukturen:**
> Två huvudfiler (`src/bmw_ai_bridge/server.py` och `workers/esys-java/EsysPsdzWorker.java`) är i dag stora och monolitiska. Det är tillfälligt: när livetester på bil har bekräftat att allt fungerar tillförlitligt delas de upp i tydliga, modulära mappar.

---

## Funktionsmatris

### E-Sys 25.10 och PSdZData 4.62.12 (BMW-kodning, VO/FA, TAL och programmering via MCP)

| Status | Funktion | Detaljer / MCP-verktyg |
| :---: |---|---|
| ✅ | **VCM-läsning (FA, SVT_ist, I-Step, VIN)** | Live-läsning via ENET / ICOM + automatisk identifiering (`esys_read_vcm`, `vehicle_discover_enet`) |
| ✅ | **Redigering av FA / VO (eftermontering)** | Lägg till/ta bort SALAPA-optioner, HO-Wort, Zeitkriterium, offlineavkodning av FP (`esys_fa_edit`) |
| ✅ | **Beräkning av SVT_soll och TAL** | Fullständig måltopologi och TAL-beräkning + XML-granskning (`esys_svt_tal_calculate`) |
| ✅ | **CAFD-sökning och återställning av förkortade namn** | 587 **OpenCAFDMap**-tabeller från communityn + **23 Cheat Sheets i XML** (`esys_cafd_inspect_search`) |
| ✅ | **FDL-patchning (Coding 1 / 2 / 3)** | Patchning av `.ncd` via bitmask eller symboliska värden, **CPS-uppdatering**, **RT-3 fail-closed BTLD-signering**, `SubCVN` (`esys_fdl_patch_ncd`) |
| ✅ | **Kodningsplan, diff och live-kodning** | NCD/FA/SVT-diff före skrivning + plan-hash vid dry-run + live-körning (`esys_coding_plan_diff`, `esys_diff_compare`, `esys_coding_execute`) |
| ✅ | **TAL-körning (flashning / driftsättning)** | Filtrerad TAL-körning med DME-spärr för `0x12`/`0x13` och spänningskrav `>= 13.2 V` (`esys_tal_execute`) |
| ✅ | **Golden Backup och verifiering av återställning** | Fullständig FA + SVT + live-NCD med SHA-256-manifest (`vehicle_snapshot_backup`, `vehicle_backups_manage`) |
| ✅ | **KIS / ODX offline-utforskare** | I-Step-horisonter, uppslag av SWE-beroenden, ODX-granskning (`esys_kis_explorer`) |
| ✅ | **FSC / SWT och säker diagnostik** | SWT-status, Service 29-autentisering, KDS-kontroll, begäran om Programming Token, SFA-ordlista (`esys_fsc_swt`, `esys_secure_diagnostics`, `esys_ecu_advanced`) |
| ✅ | **Verifierat på riktig bil (läsning / säkerhetskopia / dry-run)** | Verifierat live på BMW F48 (ENET): SVT för 20/20 styrdon, Golden Backup med 22× NCD, 54/54 telemetriavläsningar, SafetyGate; live-skrivning är nästa steg |
| ☐ | **Online-backend för Secure Coding 2.0 (NCD 2.0)** | Kräver BMW:s officiella backend-token/signeringstjänst (inte tillgänglig offline) |

---

### ISTA+ 4.62.11 och EDIABAS 7.7.3 (BMW-diagnostik, reparationsanvisningar, kopplingsscheman och Tool32 via MCP)

| Status | Funktion | Detaljer / MCP-verktyg |
| :---: |---|---|
| ✅ | **ISTA+ offlinedatabas i SQLite** | Omedelbar BM25 FTS5-sökning i två faser i `xmlvalueprimitive` och `streamdataprimitive` (`ista_search_documents`, `ista_get_document`) |
| ✅ | **Felkodsuppslag (DTC) och VIN-avkodare** | Uppslag av felkoder i hex/decimal + offlineavkodning av VIN för BMW Group enligt ISO 3779 (`ista_fault_lookup`, `ista_vin_decode`) |
| ✅ | **Interaktiva SVG-kopplingsscheman (SSP)** | Sök, extrahera, markera komponenter/stift, panorera och zooma (`ista_wiring_diagram`, `ista_component_lookup`) |
| ✅ | **Åtdragningsmoment och vätskespecifikationer** | Strukturerade värden för Nm / vinkel / byte av skruv samt specifikationer för Longlife-olja och vätskor (`ista_torques_and_specs`) |
| ✅ | **Fordonstest, testplan och åtgärdsplan** | Automatiserade arbetsflöden med ISTA+ `TestAutomation.exe` + tolkning av rapporter i XML/JSON/HTML (`ista_vehicle_test`, `ista_calculate_test_plan`, `ista_measures_plan`, `ista_test_automation_workflow`) |
| ✅ | **ABL-servicefunktioner (23 437 moduler)** | Sök, granska och kör ABL-procedurer i ISTA+ (`ista_service_functions_list`, `ista_abl_session`) |
| ✅ | **Inbyggd EDIABAS 64-bit (`api64.dll`)** | Direkt jobbkörning via ENET, ICOM och en separat worker för **D-CAN (`EdiabasLib`)** (`ediabas_run_job`, `ediabas_clear_faults`) |
| ✅ | **Tool32 BEST/2 offline-granskning** | Granska 1 433 `.prg`- och 433 `.grp`-filer (jobb, argument, resultat, tabeller) utan bil (`ediabas_sgbd_catalog`, `ediabas_sgbd_inspect_deep`) |
| ✅ | **Live-telemetri, hälsorapport och köpbesiktning** | Live-telemetri från flera styrdon, fullständig hälsorapport för fordonet och teknisk granskning inför köp (`ediabas_live_telemetry`, `vehicle_health_report`, `vehicle_pre_purchase_audit`) |
| ✅ | **Zero-Write Web UI-cockpit (PL / EN / SV)** | Lokal live-panel på `127.0.0.1:8765`, styrdonsmatris, SVG-visare och mätare (`bmw_ai_bridge.cli ui`) |
| ✅ | **Verifierat på riktig bil (ENET: läsning / telemetri / säkerhetskopia)** | Verifierat live på BMW F48 (19/19 styrdon, 88/88 telemetriavläsningar under körning, säkerhetskopia med 22× NCD) |
| ☐ | **Uppdelning i modulära mappar** | Uppdelning av monolitiska `server.py` och `EsysPsdzWorker.java` direkt efter livetesterna |

---

## Arkitektur

```mermaid
flowchart LR
    AI["AI-klient<br/>Claude / Cursor / Codex / Antigravity"] <-->|MCP stdio| MCP["bmw-ai-bridge MCP-server<br/>Python 3.11+ (40 verktyg)"]
    UI["Zero-Write Web UI-cockpit<br/>127.0.0.1:8765 (PL / EN / SV)"] -.->|SSE endast läsning| MCP

    subgraph Safety["Säkerhetslager (fail-closed)"]
        SG["SafetyGate<br/>Spänning / RPM=0 / DME-spärr<br/>Golden Backup / plan_hash"]
        ARB["VehicleBusArbiter<br/>OS-mutex / skydd mot externa appar<br/>UNKNOWN-spärr"]
    end

    MCP --> Safety
    Safety --> JAVA["Java 11 PSdZ-worker<br/>E-Sys 25.10 + PSdZData 4.62"]
    Safety --> DOTNET["C# .NET 4.8 x64-worker<br/>ISTA+ 4.62 + EDIABAS 7.7.3<br/>WorkerSafetyGuard (HMAC-SHA256)"]
    MCP --> KB["SQLite-databas offline<br/>ISTA+ FTS5 + OpenCAFDMap<br/>+ 23 Cheat Sheets i XML"]

    JAVA <-->|ENET / ICOM| CAR["BMW / MINI / RR-fordon"]
    DOTNET <-->|ENET / ICOM / D-CAN| CAR
```

---

## Så fungerar säkerheten

Varje åtgärd som ändrar något i fordonet passerar flera oberoende **fail-closed**-skydd, utformade så att inget styrdon förstörs:

| Lager | Skyddsmekanism |
|---|---|
| **1. `SafetyGate` (Python)** | Kräver uppmätt batterispänning (`>= 12.2 V` för kodning/service, `>= 13.2 V` för flashning/säkerhetslivscykel), **motorn avstängd (`RPM == 0`)** och **fordonet stillastående (`0 km/h`)** enligt färsk uppmätt telemetri. |
| **2. DME/DDE-spärr (`0x12`/`0x13`)** | Motorstyrdonen är **spärrade som standard av säkerhetsskäl** för kodning, flashning, FSC, EDIABAS och ABL. Spärren kan när som helst lyftas i `config/bridge.toml` (`[safety] protect_dme = false`) eller per anrop (`allow_dme_flash=True`). |
| **3. Golden Backup med SHA-256** | Kräver en aktuell, verifierad Golden Backup som matchar exakt samma VIN med 17 tecken före varje ändrande åtgärd. |
| **4. Tvåstegs-`confirm_plan_hash`** | Varje skrivverktyg körs som standard med `dry_run=True` och utfärdar en kryptografisk `plan_hash` för engångsbruk, bunden till mål-VIN och artefakternas SHA-256-summor (förhindrar TOCTOU-manipulation). |
| **5. `VehicleBusArbiter`** | En OS-mutex över processgränser hindrar E-Sys, ISTA+, EDIABAS och UI från att krocka på bussen; upptäcker externa BMW-appar (`E-Sys.exe`, `ISTAGUI.exe`, `Tool32`); **avbryter aldrig (`taskkill`) en pågående skrivning till ett styrdon**, utan låser i stället bussen i läget `UNKNOWN`. |
| **6. Skydd i de inbyggda workerna** | C#-`WorkerSafetyGuard` verifierar **HMAC-SHA256**-token per process + strikta allowlistor för endast läsning; Java 11 kräver symmetrisk live-verifiering av VIN med 17 tecken, XXE-säker XML, atomära skrivningar och **RT-3 fail-closed BTLD-signering**. |
| **7. Zero-Write Web UI** | Den lokala panelen på `127.0.0.1` har **inga endpoints för skrivning** och lämnar automatiskt över bussen så fort AI:n startar en åtgärd. |

---

## Fordon som stöds och förinställningar

- **Stöd för alla serier:** Täcker **258 chassikoder för BMW, MINI, Rolls-Royce och BMW Motorrad** i alla **23 PSdZ-`mainseries` (E / F / G / U / I / NA / MINI / RR / Motorrad)**.
- **Universella förinställningar (alla serier):** Innehåller **32 universella serviceprocedurer i EDIABAS** (batteriregistrering, IBS-status, CBS, DPF/SCR för diesel, ACSM EDR m.m.) och **9 universella telemetriförinställningar** som använder BMW:s officiella `.grp`-routning (`g_motor`, `d_motor`, `g_kombi`, `g_cas`, `g_dsc`, `g_egs`), så att rätt `.prg` för styrdonet i din bil väljs automatiskt.
- **Modellspecifika exempel:** Innehåller även ett utökat paket för **BMW X1 F48 / UKL2** (43 serviceprocedurer, 5 telemetriförinställningar, 12 förinställningar för FDL-kodning) som referensmall.

---

## Krav

| Komponent | Rekommenderad / testad version |
|---|---|
| OS | Windows 10 / 11 (64-bit) |
| Python | 3.11+ (64-bit) |
| JDK (för att kompilera Java-workern) | JDK 11+ eller 21 (t.ex. Eclipse Temurin) |
| .NET SDK (för att kompilera C#-workern) | .NET SDK 8/9 + **.NET Framework 4.8 Developer Pack** |
| BMW E-Sys | **25.10** (lokal installation krävs) |
| BMW PSdZData | **4.62.12** (Lite för kodning / Full för flashning) |
| BMW ISTA+ | **4.62.11** (med `SQLiteDBs` och `Testmodule`) |
| EDIABAS | **7.7.3** (ingår i ISTA+ eller fristående) |

> **Inga BMW-proprietära filer ingår i det här repot.** Du behöver egna lokala installationer av E-Sys, PSdZData, ISTA+ och EDIABAS.

### Andra versioner av ISTA+ / E-Sys (vill du ha stöd för din?)

Eftersom `setup.ps1` kompilerar båda workerna lokalt mot dina installerade bibliotek gäller:
- **Verifierat lokalt:** **E-Sys 25.10** + **PSdZData 4.62.12** + **ISTA+ 4.62.11** (64-bit).
- **Fungerar troligen direkt:** 64-bitars **ISTA+ 4.35–4.6x+** (med `Ediabas\BIN\api64.dll`) och 64-bitars **E-Sys 23.x–26.x+** (Java 11+).
- **Planerad versionsmatris för verifiering (kommer härnäst):**
  - **E-Sys:** `26.10.01`, `24.04.00`, `23.10` *(utöver verifierade `25.10`)*
  - **ISTA+ Standalone:** `4.61.40`, `4.61.30`, `4.61.20`, `4.61.12`, `4.60.40`, `4.60.30`, `4.60.20`, `4.60.13`, `4.59.12`, `4.58.41`, `4.58.32`, `4.57.30`, `4.39.20` *(utöver verifierade `4.62.11`)*
- **Äldre versioner** (t.ex. 32-bitars ISTA < 4.32, eller äldre E-Sys 3.27–3.40 / 22.x som saknar nyare PSdZ API-klasser som `SecureDiagnostics` / `SecureCoding` / `SFA`) kan misslyckas vid `javac`-kompileringen eller vid körning av `TestAutomation.exe`.

Kör du en annan version och får fel? **[Öppna ett Version Support Issue](https://github.com/VI-Vet-Bil-AB/bmw-ai-bridge/issues/new?template=version_support.md)** med felet från `.\setup.ps1` eller `doctor`. Den valfria `compat_report.txt` från mallen innehåller versioner av OS, PowerShell och Java, klassnamn i PSdZ, filnamn för EDIABAS och databaser samt namn på avsnitt i konfigurationen. Gå igenom den och ta bort personuppgifter innan du publicerar. **Ladda inte upp BMW-proprietära `.jar`-, `.dll`-, `.exe`- eller `.sqlite`-filer.**

---

## Snabbinstallation (ett kommando)

```powershell
git clone https://github.com/VI-Vet-Bil-AB/bmw-ai-bridge.git
cd bmw-ai-bridge
powershell -ExecutionPolicy Bypass -File .\setup.ps1
```

`setup.ps1` hittar automatiskt dina BMW-installationer, skapar `.venv`, kompilerar båda de inbyggda workerna (`BmwIstaBridge.exe` + `EsysPsdzWorker.class`), genererar `config/bridge.toml`, kör `bridge doctor` och skriver ut ett JSON-utdrag med `mcpServers` för **Claude Desktop, Cursor eller Antigravity**.

**Codex** använder TOML. Lägg till avsnittet `[mcp_servers.bmw-ai-bridge]` i `~/.codex/config.toml`. Kopiera värdena för `command`, `args` och `cwd` (arbetskatalog) från utskriften till var sin rad under rubriken. Skriv `namn = värde` utan avslutande kommatecken och behåll hela listan i `args`.

### Användbara CLI-kommandon

```powershell
# Diagnostik av miljön
.\.venv\Scripts\python.exe -X utf8 -m bmw_ai_bridge.cli doctor

# Kör MCP-servern (stdio)
.\.venv\Scripts\python.exe -X utf8 -m bmw_ai_bridge.cli serve

# Starta Zero-Write Web UI-cockpiten (http://127.0.0.1:8765)
.\.venv\Scripts\python.exe -X utf8 -m bmw_ai_bridge.cli ui

# Installera valfria dev/test-beroenden och kör hela den automatiska testsviten
.\.venv\Scripts\pip.exe install -e ".[dev]"
.\.venv\Scripts\pytest.exe -q
```

---

## Zero-Write Web UI-cockpit

Kör `.\.venv\Scripts\python.exe -X utf8 -m bmw_ai_bridge.cli ui` och öppna `http://127.0.0.1:8765` för en arbetspanel som fungerar helt offline, är **Zero-Write** och har en **språkväljare för PL / EN / SV** och en panel för **Utseende** i toppfältet:

![BMW AI Bridge — översikt i cockpiten, svenska och temat VVB Workshop](docs/screenshots/cockpit-overview-sv-vvb.png)

Skärmbilderna visar cockpiten utan ansluten bil, så livevärden visas som `–`. Telemetrin använder den inbyggda skrivbordssimuleringen. Inga riktiga fordonsdata visas.

<details>
<summary><strong>Fler skärmbilder (telemetri, Cheat Sheets för E-Sys, säkerhet, teman)</strong></summary>

<br/>

**Översikt med standardutseendet (engelska)**
![BMW AI Bridge — översikt](docs/screenshots/cockpit-overview.png)

**Mätare för live-telemetri och diagram i realtid (skrivbordssimulering / EDIABAS endast läsning)**
![BMW AI Bridge — live-telemetri](docs/screenshots/cockpit-telemetry.png)

**E-Sys offline: 23 sökbara Cheat Sheets i XML och OpenCAFDMap**
![BMW AI Bridge — E-Sys offline, Cheat Sheets](docs/screenshots/cockpit-esys-cheatsheets.png)

**Säkerhet: låset i bussarbitern, gränsvärden i SafetyGate och granskningslogg**
![BMW AI Bridge — säkerhet](docs/screenshots/cockpit-safety.png)

**Panelen Utseende: 8 teman, säkerhetsfärgerna är låsta**
![BMW AI Bridge — panelen Utseende](docs/screenshots/cockpit-appearance.png)

**Temat Daylight för ljusa verkstäder**
![BMW AI Bridge — temat Daylight](docs/screenshots/cockpit-overview-daylight.png)

</details>

- **Översikt:** Live-ström med AI-aktivitet, styrdonsmatris och automatisk visning av AI-kontexten.
- **ISTA+ databas:** Omedelbart offlineuppslag av felkoder (DTC), reparationsanvisningar med zoombara bilder och interaktiva SVG-kopplingsscheman.
- **Telemetri:** Mätare med endast läsning, två diagram i realtid, tidtagning 0–100 km/h, skrivbordssimulering och CSV-export.
- **E-Sys offline:** SVT-träd, 23 sökbara Cheat Sheets i XML, OpenCAFDMap-bläddrare, visning av Golden Backups och FSC/SFA-ordlistor.
- **Säkerhet:** Live-övervakning av låset i `VehicleBusArbiter`, gränsvärden i `SafetyGate` och granskningslogg för säkerhet.
- **Utseende:** Standardutseendet Workbench plus 8 färgteman (VVB Workshop, Neutral, Daylight, Graphite, Pit wall, High contrast, Nordic steel, Night shift). Valet sparas bara i webbläsaren. Ett tema kan inte ändra säkerhetsfärgerna.
- **Saknade säkerhetsvärden:** Saknad spänning, varvtal och hastighet i en mottagen ögonblicksbild visas som `–`, aldrig som `0` eller grönt. Okänt bussläge visas som en varning. Om dataströmmen bryts kan värdena på skärmen vara inaktuella tills den ansluter igen.

Omgörningen av cockpiten, vy för vy ([`ROADMAP.md`](ROADMAP.md), R-9), väntar på val av grundtema och layout. Se [mockupförslagen](docs/design/README.md#mockups); de är inte byggda än.

---

## Färdplan och kända begränsningar

Planerat arbete, öppna beslut och kända begränsningar, även punkterna från originalprojektet, finns i [`ROADMAP.md`](ROADMAP.md).

---

## Dokumentation

| Fil | Innehåll |
|---|---|
| [`ROADMAP.md`](ROADMAP.md) | Planerat och öppet arbete med fasta ID:n |
| [`CONTRIBUTING.md`](CONTRIBUTING.md) | Hur du föreslår och testar en ändring |
| [`SECURITY.md`](SECURITY.md) | Hur du rapporterar en sårbarhet |
| [`AGENTS.md`](AGENTS.md) | Kommandon, säkerhetsinvarianter och dataregler för AI-agenter och människor |
| [`REVIEW.md`](REVIEW.md) | Checklista för granskning av pull requests |
| [`docs/design/`](docs/design/README.md) | Designsystem för cockpiten, teman och mockups för omgörningen |

---

## Communitydata och erkännanden

Det här repot innehåller endast öppen kodningsmetadata från communityn (inga BMW-proprietära binärfiler):
- **OpenCAFDMap** (`data/opencafdmap/`): CAFD-mappningstabeller med fullständiga namn och FA/SA-metadata från open source-projektet [OpenCAFDMap](https://github.com/d00m2k/OpenCAFDMap) (se `data/opencafdmap/LICENSE`).
- **BMW E-Sys XML Cheat Sheets** (`data/cheatsheets/`): FDL-cheat sheets i XML från communityn, skrivna av Almaretto och BMW-kodningscommunityn (bidragsgivare till E-Sys Launcher / BimmerUtility / Bimmerpost; varje upphovspersons erkännande finns kvar i respektive XML-fil).

---

## Licens

Projektet är licensierat under **[PolyForm Noncommercial License 1.0.0](LICENSE)** (`PolyForm-Noncommercial-1.0.0`).
- Du får fritt använda, studera, forka och ändra programvaran för **privata, utbildningsmässiga och icke-kommersiella syften**.
- **Kommersiell användning är inte tillåten** utan uttryckligt skriftligt tillstånd från upphovspersonen (t.ex. kommersiella verkstäder, betalda kodningstjänster eller försäljning av härledda produkter).
- **Fristående BMW-verkstäder:** Öppna ett [GitHub Issue](https://github.com/PolcioHubi/bmw-ai-bridge/issues/new) med verkstadens namn, så ger jag gärna **kostnadsfritt skriftligt tillstånd** till intern användning för diagnos och kodning i verkstaden (det är fortfarande förbjudet att sälja eller sublicensiera `bmw-ai-bridge` eller ändrade forkar som fristående programvaruprodukt eller som hostad tjänst/SaaS).
- Medföljande communitydata från tredje part i `data/opencafdmap/` omfattas av sin egen licens i `data/opencafdmap/LICENSE`.

---

## Ansvarsfriskrivning

Programvaran tillhandahålls **"I BEFINTLIGT SKICK"** utan garantier av något slag. Fordonsdiagnos, FDL/VO-kodning och flashning av styrdon innebär alltid en risk. Använd alltid ett stabiliserat spänningsaggregat för batteriet vid kodning eller flashning, kontrollera varje dry-run-plan innan du bekräftar den och använd verktyget helt på egen risk.

<!-- Keywords: BMW MCP, ISTA MCP, ISTA+ MCP, E-Sys MCP, ESys MCP, EDIABAS MCP, Tool32 MCP, PSdZData MCP, BMW coding AI, BMW programming MCP, BMW diagnostics Model Context Protocol, FDL coding, VO coding, OpenCAFDMap, BMW kodning, BMW diagnos, BMW programmering -->
