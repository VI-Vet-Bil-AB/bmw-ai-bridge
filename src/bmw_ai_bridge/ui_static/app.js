/* ==========================================================================
   BMW Bridge — Diagnostic Workbench Frontend (Zero-Write, 100% Offline)
   ========================================================================== */
(() => {
  "use strict";

  const $ = (sel) => document.querySelector(sel);
  const $$ = (sel) => Array.from(document.querySelectorAll(sel));

  function esc(v) {
    return String(v ?? "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  }

  function fmtTime(ts) {
    if (!ts) return "";
    return new Date(Number(ts) * 1000).toLocaleTimeString("pl-PL", { hour12: false });
  }

  function fmtBytes(n) {
    const v = Number(n || 0);
    if (v < 1024) return `${v} B`;
    if (v < 1024 * 1024) return `${(v / 1024).toFixed(1)} KB`;
    return `${(v / (1024 * 1024)).toFixed(2)} MB`;
  }

  async function fetchJson(url, opts) {
    try {
      const r = await fetch(url, opts);
      const data = await r.json();
      data._http_status = r.status;
      return data;
    } catch (e) {
      return { ok: false, error: String(e) };
    }
  }

  function renderKvTable(rows) {
    return `<table class="kv-table"><tbody>${rows.map(([k, v]) => `<tr><th>${esc(k)}</th><td class="mono">${esc(v)}</td></tr>`).join("")}</tbody></table>`;
  }

  function renderIstaDocRow(d, forceWiring = false, snippetLen = 170) {
    const did = d.doc_id || d.id || "";
    const dtype = String(d.info_type || d.doc_type || "DOC");
    const isSvg = forceWiring || dtype.toUpperCase().includes("SSP");
    return `
      <button class="list-row" type="button" data-open-doc="${esc(did)}" data-open-kind="${isSvg ? "wiring" : "doc"}" data-source-db="${esc(d.source_db || "")}">
        <span class="list-row-title"><span class="tag tag-accent">${esc(dtype)}</span> ${esc(d.title || did)}</span>
        <span class="list-row-sub mono">ID ${esc(did)} ${d.validity ? `(${esc(d.validity)})` : ""}</span>
        ${d.snippet ? `<span class="list-row-snippet">${esc(String(d.snippet).slice(0, snippetLen))}</span>` : ""}
      </button>
    `;
  }

  function makeEmptyPeaks() {
    return { rpm: null, speed: null, boost: null, oil: null, minVolt: null, zero100: null };
  }

  function L(pl, en, sv) {
    if (state.lang === "sv") return sv ?? en;
    return state.lang === "en" ? en : pl;
  }

  // Generated label that applyUiLang can relabel in place (keeps results and open documents).
  function Lspan(pl, en, sv) {
    return `<span data-l3-pl="${esc(pl)}" data-l3-en="${esc(en)}" data-l3-sv="${esc(sv ?? en)}">${esc(L(pl, en, sv))}</span>`;
  }

  // Server texts carry *_i18n {pl,en,sv}; older events only have *_pl.
  function pickI18n(i18n, plText, toolName) {
    const v = i18n && typeof i18n === "object" ? i18n[state.lang] : null;
    return typeof v === "string" && v ? cleanUiCopy(v) : localizeNarration(plText, toolName);
  }

  function localizeNarration(plText, toolName) {
    if (state.lang !== "en" && state.lang !== "sv") return cleanUiCopy(plText || "");
    const raw = cleanUiCopy(plText || "");
    const map = [
      ["Obliczanie różnic planu kodowania (VO/FA vs aktualne NCD)", "Computing coding plan diff (VO/FA vs current NCD)", "Beräknar skillnader i kodningsplanen (VO/FA mot aktuella NCD)"],
      ["Dekodowanie i przeszukiwanie CAFD przez OpenCAFDMap", "Decoding & searching CAFD via OpenCAFDMap", "Avkodar och söker i CAFD via OpenCAFDMap"],
      ["Analiza bazy PSdZ KIS / I-Level / SWE", "Inspecting PSdZ KIS / I-Level / SWE database", "Granskar PSdZ-databasen KIS / I-Level / SWE"],
      ["Analiza offline plików E-Sys.", "Offline E-Sys file analysis.", "Offlineanalys av E-Sys-filer."],
      ["Rozwiązywanie skróconych nazw ('.') i mapowanie opcji FDL offline.", "Resolving trimmed names ('.') and mapping FDL options offline.", "Löser upp förkortade namn ('.') och mappar FDL-alternativ offline."],
      ["Gotowy. Oczekiwanie na polecenie MCP.", "Ready. Waiting for MCP command.", "Redo. Väntar på MCP-kommando."],
      ["Nasłuch strumienia MCP w trybie pasywnym.", "Passive MCP event stream monitor.", "Passiv avlyssning av MCP-händelseströmmen."],
      ["Gotowy — AI w trybie czuwania (oczekiwanie na polecenie MCP)", "Ready — AI on standby, waiting for an MCP command.", "Redo — AI är i viloläge och väntar på ett MCP-kommando."],
      ["Magistrala została trwale zablokowana do czasu weryfikacji operatora.", "The bus is latched until an operator verifies it.", "Bussen är spärrad tills en operatör har verifierat den."],
      ["Operacja zakończyła się błędem.", "The operation ended with an error.", "Operationen avslutades med ett fel."],
      ["Kokpit nasłuchuje strumienia MCP w trybie pasywnym Zero-Write.", "The cockpit listens to the MCP stream in passive Zero-Write mode.", "Panelen lyssnar på MCP-strömmen i passivt läge (Zero-Write)."],
    ];
    let out = raw;
    // Backend prefixes whose payload (the actual reason) must be kept.
    const prefixes = [
      ["SafetyGate zatrzymał operację:", "SafetyGate stopped the operation:", "SafetyGate stoppade operationen:"],
    ];
    for (const [p, e, s] of prefixes) {
      if (out.startsWith(p)) return `${L(p, e, s)}${out.slice(p.length)}`;
    }
    for (const [p, e, s] of map) {
      if (out.includes(p)) out = out.replace(p, L(p, e, s));
    }
    if (state.lang !== "pl" && out === raw && /[ąćęłńóśźżĄĆĘŁŃÓŚŹŻ]/.test(out) && toolName) {
      return `${L("", "MCP tool", "MCP-verktyg")}: ${toolName}`;
    }
    return out;
  }

  function renderPeaks() {
    const na = "–"; // missing value: never 0 (project rule)
    $("#pk-rpm").textContent = state.peaks.rpm != null ? `${Math.round(state.peaks.rpm)} rpm` : na;
    $("#pk-speed").textContent = state.peaks.speed != null ? `${Math.round(state.peaks.speed)} km/h` : na;
    $("#pk-boost").textContent = state.peaks.boost != null ? `${state.peaks.boost.toFixed(2)} bar` : na;
    $("#pk-oil").textContent = state.peaks.oil != null ? `${Math.round(state.peaks.oil)} °C` : na;
    $("#pk-volt").textContent = state.peaks.minVolt != null ? `${state.peaks.minVolt.toFixed(2)} V` : na;
    $("#pk-0100").textContent = state.peaks.zero100 != null ? `${state.peaks.zero100.toFixed(2)} s` : na;
  }

  function resetPeaks() {
    state.peaks = makeEmptyPeaks();
    state.zero100StartTs = null;
    state.zero100Armed = false;
    renderPeaks();
  }

  // ------------------------------------------------------------------------
  // State
  // ------------------------------------------------------------------------
  const state = {
    mode: "observer",
    latest: null,
    lastAutoFollowKey: "",
    autoFollowSuppressedTs: -Infinity, // newest result seen in a behind snapshot: nothing at or below it renders
    esysLoaded: false,
    esysData: null,

    pollingTimer: null,
    pollingActive: false,
    sseLost: false,
    pollingYielded: false,
    demoTimer: null,
    demoTick: 0,
    samples: [],
    peaks: makeEmptyPeaks(),
    zero100StartTs: null,
    zero100Armed: false,
    lastLiveVin: "",
    liveCtxGen: null,
    liveCtxInstance: "",
    liveCtxConfirming: false,
    liveCtxPending: false,
    liveCtxRetryTimer: null,
    liveCtxAwaitFresh: false,
    liveCtxEpoch: 0,
    liveCtxSeenDuring: null,
    lastLiveVinCtx: "",
    autoFollowGen: 0,
    esysFileGen: 0,
    csSearchGen: 0,

    svgScale: 1,
    svgX: 0,
    svgY: 0,
    svgDragging: false,
    svgDragStart: { x: 0, y: 0 },
  };

  // ------------------------------------------------------------------------
  // Navigation & Keyboard Shortcuts
  // ------------------------------------------------------------------------
  const TAB_ORDER = ["overview", "ista", "telemetry", "esys", "safety"];

  function switchTab(tabId) {
    $$(".rail-btn").forEach((b) => {
      const active = b.dataset.tab === tabId;
      b.classList.toggle("active", active);
      if (active) b.setAttribute("aria-current", "page");
      else b.removeAttribute("aria-current");
    });
    $$(".view").forEach((v) => v.classList.toggle("active", v.id === `view-${tabId}`));
    if (tabId === "esys" && !state.esysLoaded) loadEsysOverview();
    if (tabId === "telemetry") drawAllCharts();
  }

  $$(".rail-btn").forEach((btn) => {
    btn.addEventListener("click", () => switchTab(btn.dataset.tab));
  });

  $$(".subnav-btn").forEach((btn) => {
    btn.addEventListener("click", () => {
      const sub = btn.dataset.sub;
      $$(".subnav-btn").forEach((b) => {
        const active = b.dataset.sub === sub;
        b.classList.toggle("active", active);
        b.setAttribute("aria-selected", active ? "true" : "false");
      });
      $$(".subview").forEach((p) => p.classList.toggle("active", p.id === `sub-${sub}`));
    });
  });

  document.addEventListener("keydown", (e) => {
    const tag = (document.activeElement?.tagName || "").toLowerCase();
    if (tag === "input" || tag === "textarea" || tag === "select") return;
    if (e.metaKey || e.ctrlKey || e.altKey) return;
    if (document.querySelector("dialog[open]")) return; // keep shortcuts out of modal dialogs
    const idx = Number(e.key) - 1;
    if (idx >= 0 && idx < TAB_ORDER.length) {
      switchTab(TAB_ORDER[idx]);
    } else if (e.key === "/") {
      e.preventDefault();
      switchTab("ista");
      $("#ista-query").focus();
    }
  });

  function setMode(mode) {
    state.mode = mode;
    const obs = mode === "observer";
    $("#btn-mode-observer").classList.toggle("active", obs);
    $("#btn-mode-observer").setAttribute("aria-pressed", obs ? "true" : "false");
    $("#btn-mode-live").classList.toggle("active", !obs);
    $("#btn-mode-live").setAttribute("aria-pressed", !obs ? "true" : "false");
    if (obs) {
      stopLivePolling();
      $("#yield-banner").classList.add("hidden");
    } else {
      switchTab("telemetry");
    }
  }

  $("#btn-mode-observer").addEventListener("click", () => setMode("observer"));
  $("#btn-mode-live").addEventListener("click", () => setMode("live"));

  // ------------------------------------------------------------------------
  // Native <dialog> Media Viewer (zero broken <img> in initial DOM)
  // ------------------------------------------------------------------------
  const mediaDialog = $("#media-dialog");
  function openMediaDialog(url, caption) {
    const stage = $("#media-dialog-stage");
    stage.innerHTML = "";
    const img = document.createElement("img");
    img.src = url;
    img.alt = caption || L("Ilustracja ISTA+", "ISTA+ illustration", "ISTA+-illustration");
    stage.appendChild(img);
    $("#media-dialog-cap").textContent = caption || L("Podgląd grafiki ISTA+", "ISTA+ image preview", "Förhandsvisning av ISTA+-bild");
    mediaDialog.showModal();
  }
  function closeMediaDialog() {
    mediaDialog.close();
    $("#media-dialog-stage").innerHTML = "";
  }
  $("#media-dialog-close").addEventListener("click", closeMediaDialog);
  mediaDialog.addEventListener("click", (e) => {
    if (e.target === mediaDialog) closeMediaDialog();
  });

  function wireMediaClicks(root) {
    root.querySelectorAll("[data-media-url]").forEach((el) => {
      el.addEventListener("click", () => openMediaDialog(el.dataset.mediaUrl, el.dataset.mediaCap || ""));
    });
  }

  function wireDocOpenClicks(root) {
    root.querySelectorAll("[data-open-doc]").forEach((el) => {
      el.addEventListener("click", () => {
        const docId = el.dataset.openDoc;
        const kind = el.dataset.openKind || "doc";
        const sourceDb = el.dataset.sourceDb || "";
        switchTab("ista");
        if (kind === "wiring") openIstaWiring(docId, sourceDb);
        else openIstaDocument(docId, sourceDb);
      });
    });
  }

  // ------------------------------------------------------------------------
  // Topbar, AI Strip, ECU Matrix, MCP Stream & Safety Render
  // ------------------------------------------------------------------------
  function showPollingPause(shieldOrText) {
    state.pollingYielded = true;
    // Kept so a language switch can relabel the visible pause reason (a behind snapshot does not).
    state.pauseReason = shieldOrText;
    const sh = shieldOrText && typeof shieldOrText === "object" ? shieldOrText : null;
    const plText = sh ? sh.reason_pl : shieldOrText;
    const text = sh?.reason_i18n?.[state.lang] || (state.lang === "pl" ? plText : "");
    $("#yield-banner-text").textContent = text || L(plText || "Odczyt live wstrzymany.", "Live read paused.", "Live-läsning pausad.");
    $("#yield-banner").classList.remove("hidden");
  }

  // While the event stream is down the last snapshot is stale: live readings, shield and
  // arbiter state are shown as unknown ("–", warning), never as the last value or as free.
  function staleView(st) {
    const vctx = { ...(st.vehicle_context || {}), voltage_v: null, rpm: null, vehicle_speed_kmh: null };
    const noSse = { pl: "Brak strumienia SSE: stan nieznany", en: "No SSE stream: state unknown", sv: "Ingen SSE-ström: läget okänt" };
    const shield = {
      shield_state: "UNKNOWN",
      live_polling_allowed: st.shield?.live_polling_allowed,
      reason_pl: noSse.pl,
      reason_i18n: noSse,
    };
    return { ...st, vehicle_context: vctx, shield, arbiter: {} };
  }

  // A snapshot older than the vehicle context already shown (a live sample advanced it, or the snapshot
  // was delayed): its vehicle, telemetry, bus lock and shield are shown as unknown until a current one
  // arrives, so newer gauges are never labelled with the previous vehicle.
  function behindView(st) {
    const waiting = {
      pl: "Stan pojazdu nieaktualny: oczekiwanie na aktualizację",
      en: "Vehicle state out of date: waiting for an update",
      sv: "Fordonsläget är inaktuellt: väntar på uppdatering",
    };
    const shield = {
      shield_state: "UNKNOWN",
      live_polling_allowed: st.shield?.live_polling_allowed,
      reason_pl: waiting.pl,
      reason_i18n: waiting,
    };
    // The snapshot may come from a replaced server instance, so its safety settings (DME lock, voltage
    // limits) are unknown too, never another server's.
    // ECU results from the old snapshot are not verified for the context shown: they show as unread.
    // The active tool, narration and plan badge of a replaced server are not shown as current either.
    const ai = {
      ...(st.ai_state || {}), vin: "", last_health_snapshot: null, target_ecu: "",
      ai_active: false, current_tool: "", pending_plan_hash_prefix: "", narration_pl: waiting.pl, narration_i18n: waiting,
    };
    return { ...st, ai_state: ai, vehicle_context: {}, shield, arbiter: {}, safety_config: {} };
  }

  // Shows the latest AI result in the inspector once. A result seen in a behind snapshot may belong to
  // the previous vehicle: it is suppressed for good (also while Auto-Follow is off), so a later
  // snapshot that still carries it, or a replay of an older cached one, never renders it.
  function dispatchAutoFollow(af, behind) {
    if (!af) return;
    // Results are ordered by their server timestamp. A result seen in a behind snapshot raises the
    // watermark, and no result at or below it is ever rendered (bounded storage, no replays).
    const ts = Number(af.ts);
    if (!Number.isFinite(ts)) return;
    if (behind) {
      if (ts > state.autoFollowSuppressedTs) state.autoFollowSuppressedTs = ts;
      return;
    }
    const afKey = `${af.ts}:${af.type}:${af.doc_id || af.stream_id || af.query || af.fault_hex || ""}`;
    if (!$("#chk-autofollow").checked || afKey === state.lastAutoFollowKey || ts <= state.autoFollowSuppressedTs) return;
    state.lastAutoFollowKey = afKey;
    renderAutoFollow(af);
  }

  // While the instance is unconfirmed a result is neither shown nor suppressed: the next confirmed
  // snapshot decides.
  function autoFollowFor(ctxChange, af) {
    if (ctxChange !== "pending") dispatchAutoFollow(af, ctxChange === "stale");
  }

  // The live context as one comparable key (server instance and generation).
  function liveCtxKey() {
    return `${state.liveCtxInstance}:${state.liveCtxGen}`;
  }

  // True when a /api/state response is superseded: while it was in flight a live sample moved the
  // context (ctxAtDispatch is liveCtxKey() from before the request) to an instance other than the
  // response's own. Such a bootstrap snapshot must not switch back from that instance.
  function bootstrapSuperseded(ctxAtDispatch, snap) {
    return liveCtxKey() !== ctxAtDispatch && snap?.ui_instance !== state.liveCtxInstance;
  }

  // The vehicle context change a state snapshot represents (see noteLiveContext). While the stream is down
  // snapshots are only checked read-only (an instance confirmation can still adopt a restarted server).
  // fresh: the snapshot is a state event just received from the stream (not a cached redraw).
  // After a confirmation only such an event from the confirmed instance is shown as current: until then
  // the cached snapshot, which may predate a latch or a restart, is redrawn as unknown (also on a
  // language switch).
  function classifySnapshot(raw, fresh = false) {
    const rawGen = raw.arbiter?.vehicle_context_generation;
    if (!state.sseLost) {
      if (state.liveCtxAwaitFresh && !fresh) return "pending";
      const c = noteLiveContext(raw.ui_instance, rawGen);
      if (state.liveCtxAwaitFresh) {
        if (c === "first" || c === "same" || c === "new") state.liveCtxAwaitFresh = false;
        else if (c === "unknown") return "pending";
      }
      return c;
    }
    if (state.liveCtxPending || state.liveCtxAwaitFresh) return "pending";
    return liveContextBehind(raw.ui_instance, rawGen) ? "stale" : "unknown";
  }

  function applyStateSnapshot(raw, fresh = false) {
    if (!raw || !raw.ok) return;
    // Live telemetry belongs to one vehicle context: the server instance plus the arbiter's context
    // generation (VIN, target, transport or a clear). An older snapshot is neither cached nor shown.
    // While the stream is down nothing is adopted, but a snapshot from another server instance,
    // or one behind the context already shown, is still treated as behind.
    const ctxChange = classifySnapshot(raw, fresh);
    // "pending": the running server instance is being confirmed; everything is shown as unknown.
    const behind = ctxChange === "stale" || ctxChange === "pending";
    if (!behind) state.latest = raw;
    const st = behind ? behindView(raw) : state.sseLost ? staleView(raw) : raw;

    const ai = st.ai_state || {};
    const shield = st.shield || {};
    const vctx = st.vehicle_context || {};
    const arb = st.arbiter || {};
    const scfg = st.safety_config || {};

    // Top instrument bar
    const na = "–"; // missing value: never 0 (project rule)
    const vin = vctx.vin || ai.vin || "";
    $("#top-vin").textContent = vin || L("Brak sesji", "No session", "Ingen session");
    // A newer context or another server instance clears the previous context's samples; a sample still
    // in flight for it is dropped by the generation check in pollLiveOnce, so the poll that discovered
    // the vehicle is not cancelled.
    // A change of the displayed VIN (also the AI-state fallback, which the generation does not cover)
    // starts a new poll generation as well, so a sample in flight for the previous vehicle is discarded.
    // Only a change within the context the previous VIN was seen in counts: when the context advanced
    // in between (for example a sample for the new vehicle arrived first), the reset already happened.
    const ctxKey = liveCtxKey();
    const vinChanged = Boolean(vin && state.lastLiveVin && vin !== state.lastLiveVin && state.lastLiveVinCtx === ctxKey);
    if (vin) {
      state.lastLiveVin = vin;
      state.lastLiveVinCtx = ctxKey;
    }
    if (state.telemetryMode === "live" && (vinChanged || ctxChange === "new")) {
      if (vinChanged && state.pollingActive) restartLivePolling();
      resetTelemetryBuffer("live", true);
    }
    const iface = vctx.interface || scfg.default_interface || "ENET";
    const ip = vctx.target_ip || scfg.default_enet_ip || "";
    // Behind the context shown, the connection is unknown too (not the ENET default).
    $("#top-iface").textContent = behind ? na : ip ? `${iface} ${ip}` : iface;
    $("#top-volt").textContent = vctx.voltage_v != null ? `${Number(vctx.voltage_v).toFixed(2)} V` : na;
    $("#top-rpm").textContent = vctx.rpm != null ? `${Math.round(Number(vctx.rpm))} rpm` : na;
    $("#top-speed").textContent = vctx.vehicle_speed_kmh != null ? `${Math.round(Number(vctx.vehicle_speed_kmh))} km/h` : na;

    // Shield pill
    const sp = $("#shield-pill");
    // A missing shield state is unknown, never "bus free" (unknown is never shown as pass).
    const shState = shield.shield_state || "UNKNOWN";
    sp.classList.remove("state-ok", "state-warn", "state-danger");
    if (shState === "CLEAR") {
      sp.classList.add("state-ok");
      $("#shield-text").textContent = L("Magistrala wolna", "Bus free", "Bussen ledig");
    } else if (shState === "UNRESOLVED_LATCH") {
      sp.classList.add("state-danger");
      $("#shield-text").textContent = L("Blokada UNKNOWN", "UNKNOWN Latch", "Spärr UNKNOWN");
    } else {
      sp.classList.add("state-warn");
      const rem = shield.cooldown_remaining_s ? ` (${shield.cooldown_remaining_s} s)` : "";
      const labels = {
        AI_ACTIVE: L("AI aktywne", "AI active", "AI aktiv"),
        AI_COOLDOWN: L("Wyciszanie po AI", "AI cooldown", "Paus efter AI"),
        PLAN_PENDING: L("Aktywny plan_hash", "Pending plan_hash", "Väntande plan_hash"),
        BUS_LOCKED: L("Magistrala zajęta", "Bus locked", "Bussen låst"),
        EXTERNAL_BMW_TOOL: L("Zewnętrzne narzędzie BMW", "External BMW tool", "Externt BMW-verktyg"),
        UNKNOWN: L("Status magistrali nieznany", "Bus status unknown", "Bussens status okänd"),
      };
      $("#shield-text").textContent = state.sseLost
        ? L("Status magistrali nieznany (brak SSE)", "Bus status unknown (no SSE)", "Status för bussen okänd (ingen SSE)")
        : `${labels[shState] || shState}${rem}`;
    }
    sp.title = shield.reason_i18n?.[state.lang] || shield.reason_pl || "";

    // AI-Priority Yield banner. A snapshot behind the context shown neither pauses nor resumes: the last
    // current shield or poll keeps deciding.
    if (behind) {
      // unchanged
    } else if (state.pollingActive && !shield.live_polling_allowed) {
      showPollingPause(shield);
    } else if (state.pollingActive && shield.live_polling_allowed && state.pollingYielded) {
      state.pollingYielded = false;
      $("#yield-banner").classList.add("hidden");
    } else if (!state.pollingActive) {
      $("#yield-banner").classList.add("hidden");
    }

    // AI status strip
    const strip = $("#ai-strip");
    strip.classList.toggle("is-active", Boolean(ai.ai_active));
    strip.classList.toggle("is-danger", ai.severity === "danger" || shState === "UNRESOLVED_LATCH");
    $("#ai-phase").textContent = ai.current_phase || "IDLE";
    $("#ai-narration").textContent = pickI18n(ai.narration_i18n, ai.narration_pl || "Gotowy. Oczekiwanie na polecenie MCP.", ai.current_tool);
    $("#ai-detail").textContent = pickI18n(ai.detail_i18n, ai.detail_pl || "Nasłuch strumienia MCP w trybie pasywnym.", "");
    $("#ai-tool").textContent = ai.current_tool || L("brak narzędzia", "no tool", "inget verktyg");
    const badge = $("#ai-badge");
    badge.textContent = ai.badge || L("Czuwanie", "Standby", "Viloläge");
    badge.className = `tag tag-${ai.severity || "info"}`;
    const callsN = ai.tool_call_count || 0;
    $("#ai-call-count").textContent = L(`${callsN} wywołań`, `${callsN} calls`, `${callsN} anrop`);

    // A missing safety_config field is unknown: never shown as unlocked/green or as a default value (R-2).
    const dmes = Array.isArray(scfg.protected_dme_addresses) && scfg.protected_dme_addresses.length
      ? scfg.protected_dme_addresses.join(" / ")
      : na;
    const dmeLockEl = $("#hero-dme-lock");
    if (typeof scfg.dme_protection_enabled !== "boolean") {
      dmeLockEl.textContent = L("DME: status nieznany", "DME: status unknown", "DME: status okänd");
      dmeLockEl.className = "tag tag-warn mono";
    } else if (scfg.dme_protection_enabled) {
      dmeLockEl.textContent = L(`DME ${dmes} chronione`, `DME ${dmes} protected`, `DME ${dmes} skyddade`);
      dmeLockEl.className = "tag tag-danger mono";
    } else {
      dmeLockEl.textContent = L("DME: pełny dostęp (odblokowane)", "DME: full access (unlocked)", "DME: full åtkomst (upplåst)");
      dmeLockEl.className = "tag tag-ok mono";
    }

    const planBadge = $("#ai-plan-badge");
    if (ai.pending_plan_hash_prefix) {
      planBadge.textContent = `Plan ${ai.pending_plan_hash_prefix}`;
      planBadge.classList.remove("hidden");
    } else {
      planBadge.classList.add("hidden");
    }

    // ECU Topology Matrix (VIN-scoped so previous vehicle faults never bleed into new VIN, #54)
    renderEcuMatrix(st.ecu_catalog || [], ai, scfg, vin);

    // MCP Stream
    renderStream(st.recent_events || []);

    // Auto-Follow Inspector
    autoFollowFor(ctxChange, ai.last_auto_follow);

    // Piggyback readings into instruments when idle (also clear stale readings when absent, #56).
    // During a bus latch (seen by this tab or reported by the server) the stored readings predate it:
    // the gauges stay "–".
    if (!state.demoTimer && !state.pollingActive) {
      const latched = Boolean(state.liveLatch) || shState === "UNRESOLVED_LATCH" || Boolean(arb.unresolved_operation?.active);
      const idle = latched ? {} : vctx;
      updateInstrument("inst-volt", idle.voltage_v ?? null, 10, 15.5, 2);
      updateInstrument("inst-rpm", idle.rpm ?? null, 0, 7500, 0);
      updateInstrument("inst-speed", idle.vehicle_speed_kmh ?? null, 0, 280, 0);
    }

    // Safety & Arbiter view
    renderSafetyView(arb, scfg, shield, st.audit_tail || []);
  }

  function cleanUiCopy(txt) {
    return String(txt || "").replace(/[\u{1F300}-\u{1FAFF}\u26A1\u26D4\u26A0\uFE0F]/gu, "").trim();
  }

  function renderEcuMatrix(catalog, ai, scfg, currentVin) {
    const grid = $("#ecu-topology-grid");
    const rawHealth = ai.last_health_snapshot || {};
    const curV = String(currentVin || "").trim().toUpperCase();
    const hV = String(rawHealth.vin || "").trim().toUpperCase();
    const health = (curV && hV && curV !== hV) ? {} : rawHealth;
    const faultEcus = new Set();
    const okEcus = new Set();

    (health.fault_ecu_ids || []).forEach((tok) => {
      const s = String(tok || "").toUpperCase();
      if (s) faultEcus.add(s);
    });
    (health.dtcs || []).forEach((d) => {
      [d.group, d.ecu, d.sgbd, d.module].forEach((tok) => {
        const s = String(tok || "").toUpperCase();
        if (s) faultEcus.add(s);
      });
    });
    (health.ecus || []).forEach((e) => {
      if (!e || e.responding === false || e.dtc_read_ok === false) return;
      [e.group, e.name, e.ecu, e.sgbd].forEach((tok) => {
        const s = String(tok || "").toUpperCase();
        if (s) okEcus.add(s);
      });
    });
    const activeTarget = String(ai.target_ecu || "").toUpperCase();

    grid.innerHTML = catalog.map((ec) => {
      const nameU = String(ec.name || "").toUpperCase();
      const grpU = String(ec.grp || "").toUpperCase();
      const hexU = String(ec.diag_hex || "").toUpperCase();
      let cls = "ecu-cell";
      if (ec.protected && scfg.dme_protection_enabled) cls += " state-protected";
      if (faultEcus.has(nameU) || faultEcus.has(grpU)) cls += " state-fault";
      else if (okEcus.has(nameU) || okEcus.has(grpU)) cls += " state-ok";
      if (activeTarget && (nameU.includes(activeTarget) || grpU.includes(activeTarget) || hexU.includes(activeTarget))) {
        cls += " state-active";
      }
      const shortQuery = String(ec.name || "").split("/")[0].trim();
      return `
        <button class="${cls}" type="button" data-ecu-query="${esc(shortQuery)}" title="${esc(ec.role)} (${esc(ec.grp)}). ${L("Kliknij, aby wyszukać schematy w ISTA+.", "Click to search wiring diagrams in ISTA+.", "Klicka för att söka kopplingsscheman i ISTA+.")}">
          <span class="ecu-row-top">
            <span class="ecu-name">${esc(ec.name)}</span>
            <span class="ecu-hex mono">${esc(ec.diag_hex)}</span>
          </span>
          <span class="ecu-role">${esc(ec.role)}</span>
        </button>
      `;
    }).join("");

    grid.querySelectorAll("[data-ecu-query]").forEach((btn) => {
      btn.addEventListener("click", () => {
        switchTab("ista");
        $("#ista-mode").value = "wiring";
        $("#ista-query").value = btn.dataset.ecuQuery;
        runIstaSearch();
      });
    });
  }

  function renderStream(events) {
    const el = $("#mcp-timeline");
    const visible = events.slice(0, 50);
    $("#timeline-count").textContent = events.length > 50
      ? L(`50 z ${events.length} zdarzeń`, `50 of ${events.length} events`, `50 av ${events.length} händelser`)
      : L(`${events.length} zdarzeń`, `${events.length} events`, `${events.length} händelser`);
    if (!events.length) {
      el.innerHTML = `<div class="empty-box"><p>${esc(L("Brak zarejestrowanych wywołań w tej sesji. Uruchom narzędzie MCP w czacie, aby zobaczyć jego przebieg i czas wykonania.", "No recorded tool calls in this session yet. Invoke an MCP tool in chat to watch its progress and latency.", "Inga registrerade verktygsanrop i den här sessionen ännu. Anropa ett MCP-verktyg i chatten för att följa förlopp och svarstid."))}</p></div>`;
      return;
    }
    const endedIds = new Set(events.filter((e) => e && e.stage === "end" && e.id).map((e) => e.id));
    el.innerHTML = visible.map((ev) => {
      const sev = ev.severity || "info";
      const dur = ev.duration_ms != null
        ? `${Math.round(ev.duration_ms)} ms`
        : (ev.stage === "start" ? (endedIds.has(ev.id) ? L("zakończone", "completed", "klar") : L("w toku", "running", "pågår")) : "");
      return `
        <div class="stream-row">
          <div class="stream-top">
            <span class="tag tag-${esc(sev)}">${esc(ev.badge || ev.phase || "MCP")}</span>
            <span class="mono" style="font-size:11.5px;color:var(--fg-muted);">${esc(fmtTime(ev.ts))}${dur ? ` (${esc(dur)})` : ""}</span>
          </div>
          <div class="stream-title">${esc(pickI18n(ev.title_i18n, ev.title_pl || ev.tool, ev.tool))}</div>
          ${ev.detail_pl ? `<div class="stream-detail">${esc(pickI18n(ev.detail_i18n, ev.detail_pl, ev.tool))}</div>` : ""}
          <div class="stream-meta mono">
            <span>${esc(ev.tool || "")}</span>
            ${ev.target_ecu ? `<span>ECU ${esc(ev.target_ecu)}</span>` : ""}
            ${ev.vin ? `<span>VIN ${esc(ev.vin)}</span>` : ""}
          </div>
        </div>
      `;
    }).join("");
  }

  async function renderAutoFollow(af) {
    const myGen = (state.autoFollowGen = (state.autoFollowGen || 0) + 1);
    const body = $("#spotlight-body");
    $("#spotlight-type").textContent = af.title || af.type || L("Kontekst", "Context", "Kontext");

    if (af.type === "fault" && af.fault_hex) {
      body.innerHTML = `<div class="empty-box"><p>${L("Wczytywanie opisu błędu", "Loading fault description", "Läser in felbeskrivning")} ${esc(af.fault_hex)}...</p></div>`;
      const data = await fetchJson(`/api/ista/fault/${encodeURIComponent(af.fault_hex)}`);
      if (myGen !== state.autoFollowGen) return;
      body.innerHTML = buildFaultHtml(data, true);
      wireDocOpenClicks(body);
    } else if (af.type === "document" && af.doc_id) {
      body.innerHTML = `<div class="empty-box"><p>${L("Wczytywanie dokumentu", "Loading document", "Läser in dokument")} ${esc(af.doc_id)}...</p></div>`;
      const data = await fetchJson(`/api/ista/document/${encodeURIComponent(af.doc_id)}`);
      if (myGen !== state.autoFollowGen) return;
      body.innerHTML = buildDocumentHtml(data);
      wireMediaClicks(body);
    } else if (af.type === "wiring" && af.doc_id) {
      body.innerHTML = `<div class="empty-box"><p>${L("Wczytywanie schematu", "Loading wiring diagram", "Läser in kopplingsschema")} ${esc(af.doc_id)}...</p></div>`;
      const data = await fetchJson(`/api/ista/wiring/${encodeURIComponent(af.doc_id)}`);
      if (myGen !== state.autoFollowGen) return;
      if (data.svg_url) {
        body.innerHTML = `
          <div style="margin-bottom:10px;">
            <button class="btn btn-sm btn-primary" id="btn-af-wiring" type="button">${L("Otwórz schemat z powiększeniem w ISTA+", "Open zoomable diagram in ISTA+", "Öppna zoombart schema i ISTA+")}</button>
          </div>
          <div class="media-item" data-media-url="${esc(data.svg_url)}" data-media-cap="${esc(af.title)}">
            <img src="${esc(data.svg_url)}" alt="${esc(af.title)}" style="height:260px;" />
          </div>
        `;
        wireMediaClicks(body);
        body.querySelector("#btn-af-wiring").addEventListener("click", () => {
          switchTab("ista");
          openIstaWiring(af.doc_id);
        });
      } else {
        body.innerHTML = `<div class="empty-box"><p>${L("Schemat", "Diagram", "Schemat")} ${esc(af.doc_id)} ${L("nie zawiera grafiki SVG.", "has no SVG graphic.", "saknar SVG-grafik.")}</p></div>`;
      }
    } else if (af.type === "wiring") {
      if (af.media_filename || af.stream_id) {
        const fname = af.media_filename || `ista_stream_${af.stream_id}.svg`;
        const sUrl = `/api/media/${encodeURIComponent(fname)}`;
        body.innerHTML = `
          <div class="media-item" data-media-url="${esc(sUrl)}" data-media-cap="${esc(af.title || `Stream ${af.stream_id || fname}`)}">
            <img src="${esc(sUrl)}" alt="${esc(af.title || `Stream ${af.stream_id || fname}`)}" style="height:260px;" />
          </div>
        `;
        wireMediaClicks(body);
      } else if (af.query) {
        body.innerHTML = `<div class="empty-box"><p>${L("Wyszukiwanie schematów SSP dla", "Searching SSP diagrams for", "Söker SSP-scheman för")} „${esc(af.query)}”...</p></div>`;
        const data = await fetchJson(`/api/ista/search?info_type=SSP&q=${encodeURIComponent(af.query)}&limit=8`);
        if (myGen !== state.autoFollowGen) return;
        const hits = data.results || [];
        if (hits.length) {
          body.innerHTML = hits.map((h) => `
            <div class="doc-card">
              <div class="doc-title">${esc(h.title || h.doc_id)}</div>
              <div class="doc-meta"><span class="badge">${esc(h.doc_type || "SSP")}</span><span class="mono">${esc(h.doc_id || "")}</span></div>
              <button class="btn btn-sm" data-open-doc="${esc(h.doc_id || "")}" data-open-kind="wiring" data-source-db="${esc(h.source_db || "")}" type="button">${L("Otwórz w ISTA+", "Open in ISTA+", "Öppna i ISTA+")}</button>
            </div>
          `).join("");
          wireDocOpenClicks(body);
        } else {
          body.innerHTML = `<div class="empty-box"><p>${L("Brak schematów SSP pasujących do", "No SSP diagrams match", "Inga SSP-scheman matchar")} „${esc(af.query)}”.</p></div>`;
        }
      } else {
        body.innerHTML = `<div class="empty-box"><p>${L("Oczekiwanie na szczegóły schematu elektrycznego SSP...", "Waiting for SSP wiring diagram details...", "Väntar på detaljer för SSP-kopplingsschemat...")}</p></div>`;
      }
    } else if (af.type === "health_report") {
      const s = af.summary || {};
      const dtcRows = (af.dtcs || []).slice(0, 15).map((d) => {
        const hex = d.fault_hex || d.code_hex || d.code || d.hex || "";
        return `<tr>
          <td class="mono">${esc(hex)}</td>
          <td>${esc(d.sgbd || d.ecu || d.group || "")}</td>
          <td>${esc(d.ecu_text || d.description || d.text || "")}</td>
          <td>${hex ? `<button class="btn btn-sm" data-open-fault="${esc(hex)}" type="button">ISTA+</button>` : ""}</td>
        </tr>`;
      }).join("");
      body.innerHTML = `
        <div class="summary-bar" style="margin-bottom:10px;">
          <div class="sum-item"><span>${L("Błędy DTC", "DTCs", "Felkoder (DTC)")}</span><strong class="mono">${esc(s.dtc_count ?? "–")}</strong></div>
          <div class="sum-item"><span>${L("Sterowniki", "ECUs", "Styrdon")}</span><strong class="mono">${esc(s.ecus_scanned ?? "–")}</strong></div>
          <div class="sum-item"><span>${L("Napięcie KL30", "KL30 voltage", "KL30-spänning")}</span><strong class="mono">${s.voltage_v != null ? `${Number(s.voltage_v).toFixed(2)} V` : "–"}</strong></div>
        </div>
        ${dtcRows
          ? `<table class="grid-table"><thead><tr><th>${L("Kod", "Code", "Kod")}</th><th>${L("ECU", "ECU", "Styrdon")}</th><th>${L("Opis", "Description", "Beskrivning")}</th><th>${L("Akcja", "Action", "Åtgärd")}</th></tr></thead><tbody>${dtcRows}</tbody></table>`
          : (s.dtc_count == null
            ? `<div class="empty-box"><p>${L("Liczba błędów DTC nieznana.", "DTC count unknown.", "Antalet felkoder är okänt.")}</p></div>`
            : Number(s.dtc_count) > 0
            ? `<div class="empty-box"><p>${L("Wykryto błędy DTC:", "DTCs found:", "Hittade felkoder:")} ${esc(s.dtc_count)} ${L("(szczegóły w pełnym raporcie).", "(details in the full report).", "(detaljer i den fullständiga rapporten).")}</p></div>`
            : `<div class="empty-box"><p>${L("Nie wykryto błędów DTC.", "No DTCs found.", "Inga felkoder hittades.")}</p></div>`)}
      `;
      body.querySelectorAll("[data-open-fault]").forEach((btn) => {
        btn.addEventListener("click", () => {
          switchTab("ista");
          $("#ista-mode").value = "fault";
          $("#ista-query").value = btn.dataset.openFault;
          runIstaSearch();
        });
      });
    } else if (af.type === "diff") {
      const rows = (af.differences || []).slice(0, 25).map((d) => `
        <tr>
          <td class="mono">${esc(d.did_hex || d.datagroup || d.did || d.group || d.ecu || "")}</td>
          <td>${esc(d.function_name || d.function || d.name || d.key || "")}</td>
          <td class="mono" style="color:var(--danger);">${esc(d.option_a || d.value_a_hex || (d.before ?? d.old ?? ""))}</td>
          <td class="mono" style="color:var(--ok);">${esc(d.option_b || d.value_b_hex || (d.after ?? d.new ?? ""))}</td>
        </tr>
      `).join("");
      body.innerHTML = rows
        ? `<table class="grid-table"><thead><tr><th>${L("Grupa", "Group", "Grupp")}</th><th>${L("Parametr", "Parameter", "Parameter")}</th><th>${L("Przed", "Before", "Före")}</th><th>${L("Po", "After", "Efter")}</th></tr></thead><tbody>${rows}</tbody></table>`
        : `<div class="empty-box"><p>${L("Liczba wykrytych różnic:", "Differences found:", "Antal skillnader:")} ${esc(af.diff_count ?? "–")}.</p></div>`;
    }
  }

  function renderSafetyView(arb, scfg, shield, auditTail) {
    const unres = arb.unresolved_operation || {};
    const rawOwner = String(arb.owner || "");
    const holder = (arb.locked && rawOwner && rawOwner.toLowerCase() !== "none") ? rawOwner : "";
    const esysOpen = arb.esys_server_connection_open === true;

    const badge = $("#arb-state-badge");
    // Missing shield state is unknown, never "free" (same rule as the header pill).
    const shState = shield.shield_state || "UNKNOWN";
    if (unres.active || shState === "UNRESOLVED_LATCH") {
      badge.textContent = L("Blokada UNKNOWN", "UNKNOWN lock", "UNKNOWN-spärr");
      badge.className = "tag tag-danger";
    } else if (shState === "EXTERNAL_BMW_TOOL") {
      badge.textContent = L("Zewnętrzne narzędzie BMW", "External BMW tool", "Externt BMW-verktyg");
      badge.className = "tag tag-warn";
    } else if (shState === "UNKNOWN" && !arb.locked && !holder && !esysOpen) {
      badge.textContent = L("Status nieznany", "Status unknown", "Status okänd");
      badge.className = "tag tag-warn";
    } else if (arb.locked || holder || esysOpen || shState !== "CLEAR") {
      const shLabel = holder || (esysOpen ? "esys_server" : shState);
      badge.textContent = `${L("Zajęta", "Busy", "Upptagen")} (${shLabel})`;
      badge.className = "tag tag-warn";
    } else {
      badge.textContent = L("Wolna", "Free", "Ledig");
      badge.className = "tag tag-ok";
    }

    const extProcs = Array.isArray(arb.external_bmw_processes) ? arb.external_bmw_processes : [];
    const extState = arb.external_bus_state?.state || "–";
    const arbRows = [
      [L("Tarcza priorytetu AI", "AI priority shield", "AI-prioritetsskydd"), shield.shield_state || "–"],
      [L("Posiadacz magistrali", "Bus lock owner", "Bussens låsägare"), holder || (esysOpen ? "esys_server" : (shState === "CLEAR" && !arb.locked ? L("brak (wolna)", "none (free)", "ingen (ledig)") : "–"))],
      [L("Sesja E-Sys Server", "E-Sys Server session", "E-Sys Server-session"), typeof arb.esys_server_connection_open !== "boolean" ? "–" : (esysOpen ? L("Aktywna", "Open", "Öppen") : L("Zamknięta", "Closed", "Stängd"))],
      [L("Zewnętrzne procesy BMW", "External BMW processes", "Externa BMW-processer"), extProcs.length ? extProcs.join(", ") : extState],
      [L("Blokada unresolved", "Unresolved latch", "Olöst spärr"), unres.active ? `${L("Aktywna", "Active", "Aktiv")} (${unres.operation || L("nieznana", "unknown", "okänd")})` : ("unresolved_operation" in arb ? L("Brak", "None", "Ingen") : "–")],
      [L("Tryb serwera UI", "UI server mode", "UI-serverns läge"), L("Zero-Write (brak endpointów zapisu)", "Zero-Write (no write endpoints)", "Zero-Write (inga skrivendpoints)")],
    ];
    $("#arbiter-details").innerHTML = renderKvTable(arbRows);

    // Missing config values are "–", never a default limit, "No", "Blocked" or "Disabled" (R-2).
    const notConfigured = () => `– (${L("brak w konfiguracji", "not configured", "inte konfigurerat")})`;
    const volt = (v) => (typeof v === "number" && Number.isFinite(v) ? `${v} V` : notConfigured());
    const yesNo = (v, yes, no) => (typeof v === "boolean" ? (v ? yes : no) : "–");
    const dmeAddrs = Array.isArray(scfg.protected_dme_addresses) && scfg.protected_dme_addresses.length
      ? scfg.protected_dme_addresses.join(", ")
      : "–";
    const safRows = [
      [
        L("Ochrona DME / DDE", "DME / DDE protection", "DME-/DDE-skydd"),
        yesNo(
          scfg.dme_protection_enabled,
          L(`Aktywna (${dmeAddrs})`, `Active (${dmeAddrs})`, `Aktivt (${dmeAddrs})`),
          L("Wyłączona — pełny dostęp", "Disabled — full access", "Avstängt – full åtkomst"),
        ),
      ],
      [L("Minimalne napięcie (kodowanie)", "Minimum voltage (coding)", "Minsta spänning (kodning)"), volt(scfg.min_voltage_coding_v)],
      [L("Minimalne napięcie (flash)", "Minimum voltage (flash)", "Minsta spänning (flash)"), volt(scfg.min_voltage_flash_v)],
      [L("Wymagany Golden Backup", "Golden Backup required", "Golden Backup krävs"), yesNo(scfg.require_golden_backup, L("Tak", "Yes", "Ja"), L("Nie", "No", "Nej"))],
      [L("Wymagana świeża telemetria", "Fresh telemetry required", "Färsk telemetri krävs"), yesNo(scfg.require_measured_telemetry_for_live_writes, L("Tak (RPM=0, 0 km/h)", "Yes (RPM=0, 0 km/h)", "Ja (RPM=0, 0 km/h)"), L("Nie", "No", "Nej"))],
      [L("Mutujący TestAutomation", "Mutating TestAutomation", "Muterande TestAutomation"), yesNo(scfg.allow_mutating_test_automation, L("Dozwolony", "Allowed", "Tillåten"), L("Zablokowany", "Blocked", "Blockerad"))],
    ];
    $("#safety-details").innerHTML = renderKvTable(safRows);

    $("#audit-count").textContent = `${auditTail.length} ${L("wpisów", "entries", "poster")}`;
    if (!auditTail.length) {
      $("#audit-log-table").innerHTML = `<div class="empty-box"><p>${L("Brak wpisów w dzienniku audytu.", "No entries in the audit log.", "Inga poster i granskningsloggen.")}</p></div>`;
    } else {
      $("#audit-log-table").innerHTML = `
        <table class="grid-table">
          <thead><tr><th>${L("Czas", "Time", "Tid")}</th><th>${L("Zdarzenie", "Event", "Händelse")}</th><th>${L("Faza", "Phase", "Fas")}</th><th>VIN</th><th>${L("Szczegóły", "Details", "Detaljer")}</th></tr></thead>
          <tbody>
            ${auditTail.map((r) => {
              const p = (r && typeof r.payload === "object" && r.payload) ? r.payload : {};
              const phase = p.phase || p.risk || r.phase || r.risk || "audit";
              const vin = p.vin || r.vin || "";
              const detail = p.reason || p.op || p.operation || p.action || p.cmd || p.procedure || p.target || r.reason || r.op || r.operation || JSON.stringify(p && Object.keys(p).length ? p : r).slice(0, 150);
              return `
              <tr>
                <td class="mono">${esc(r.ts || r.timestamp || r.timestamp_utc || "")}</td>
                <td class="mono">${esc(r.event || r.audit_event || r._source || "")}</td>
                <td><span class="tag tag-accent">${esc(phase)}</span></td>
                <td class="mono">${esc(vin)}</td>
                <td>${esc(detail)}</td>
              </tr>`;
            }).join("")}
          </tbody>
        </table>
      `;
    }
  }

  // ------------------------------------------------------------------------
  // VIEW 2: ISTA+ SEARCH, REPAIR IMAGES & SVG PAN/ZOOM
  // ------------------------------------------------------------------------
  function buildFaultHtml(data, compact = false) {
    if (!data || !data.ok) {
      return `<div class="empty-box"><p>${L("Brak wyników w lokalnej bazie ISTA+:", "No results in the local ISTA+ database:", "Inga träffar i den lokala ISTA+-databasen:")} ${esc(data?.error || L("nie znaleziono", "not found", "hittades inte"))}.</p></div>`;
    }
    const faults = data.fault_matches || data.faults || [];
    const docs = data.related_documents || data.documents || data.results || [];
    let html = "";
    if (faults.length) {
      html += `<h3>${L("Opisy błędu", "Fault descriptions", "Felbeskrivningar")} (${faults.length})</h3>`;
      html += faults.slice(0, compact ? 5 : 20).map((f) => `
        <div class="list-row" style="cursor:default;">
          <div class="list-row-title mono">${esc(f.fault_code_hex || f.code || data.fault_hex || "")} ${esc(f.title || f.description || "")}</div>
          <div class="list-row-sub">${esc(f.ecu_group || f.ecu || "")}</div>
          ${f.explanation || f.repair_note ? `<div class="list-row-snippet">${esc(f.explanation || f.repair_note)}</div>` : ""}
        </div>
      `).join("");
    }
    if (docs.length) {
      html += `<h3>${Lspan("Powiązane dokumenty i procedury", "Related documents and procedures", "Relaterade dokument och procedurer")} (${docs.length})</h3>`;
      html += docs.slice(0, compact ? 8 : 30).map((d) => renderIstaDocRow(d, false, 170)).join("");
    }
    if (!html) {
      html = `<div class="empty-box"><p>${L("Brak bezpośrednich dokumentów dla kodu", "No direct documents for code", "Inga direkta dokument för koden")} ${esc(data.fault_hex || "")} (dec ${esc(data.fault_decimal ?? "")}). ${L("Wyszukaj opis usterki w trybie", "Search for the fault description in mode", "Sök efter felbeskrivningen i läget")} ${esc(UI_I18N[state.lang]?.ista_opt_docs || "")}.</p></div>`;
    }
    return html;
  }

  function buildDocumentHtml(data) {
    if (!data || !data.ok) {
      return `<div class="empty-box"><p>${L("Nie udało się otworzyć dokumentu:", "Could not open the document:", "Kunde inte öppna dokumentet:")} ${esc(data?.error || L("błąd odczytu", "read error", "läsfel"))}.</p></div>`;
    }
    const media = (data.exported_media || []).filter((m) => m.url);
    if (!media.length && data.exported_url) {
      media.push({ url: data.exported_url });
    }
    const meta = [
      data.doc_type ? `<span class="tag tag-accent">${esc(data.doc_type)}</span>` : "",
      data.doc_id ? `<span class="tag tag-neutral mono">ID ${esc(data.doc_id)}</span>` : "",
      data.aw_number ? `<span class="tag tag-info mono">AW ${esc(data.aw_number)}</span>` : "",
      data.validity ? `<span class="tag tag-neutral">${esc(data.validity)}</span>` : "",
    ].join(" ");

    const mediaHtml = media.length
      ? `
        <h3>${L("Ilustracje krok po kroku", "Step-by-step illustrations", "Steg-för-steg-illustrationer")} (${media.length}). ${L("Kliknij, aby powiększyć.", "Click to enlarge.", "Klicka för att förstora.")}</h3>
        <div class="media-grid">
          ${media.map((m, idx) => `
            <button class="media-item" type="button" data-media-url="${esc(m.url)}" data-media-cap="${esc(data.title || data.doc_id)} (${L("Ilustracja", "Illustration", "Illustration")} ${idx + 1})">
              <img src="${esc(m.url)}" alt="${L("Ilustracja", "Illustration", "Illustration")} ${idx + 1}" />
              <span class="media-label">${L("Ilustracja", "Illustration", "Illustration")} ${idx + 1}</span>
            </button>
          `).join("")}
        </div>
      `
      : "";

    const bodyText = data.text || data.text_content || data.content || "";
    return `
      <div style="display:flex;gap:6px;flex-wrap:wrap;margin-bottom:10px;">${meta}</div>
      ${mediaHtml}
      <h3>${L("Treść procedury", "Procedure text", "Procedurtext")}</h3>
      <div class="prose-doc">${esc(bodyText || L("Dokument nie zawiera warstwy tekstowej. Zobacz ilustracje powyżej.", "The document has no text layer. See the illustrations above.", "Dokumentet saknar textlager. Se illustrationerna ovan."))}</div>
    `;
  }

  async function openIstaDocument(docId, sourceDb = "") {
    const gen = (state.istaViewGen = (state.istaViewGen || 0) + 1);
    $("#svg-controls").classList.add("hidden");
    setIstaTitle(["Wczytywanie", "Loading", "Läser in"], ` ${docId}...`);
    $("#ista-viewer-body").innerHTML = `<div class="empty-box"><p>${L("Pobieranie dokumentu i eksportowanie ilustracji z ISTA+ SQLite...", "Fetching the document and exporting illustrations from ISTA+ SQLite...", "Hämtar dokumentet och exporterar illustrationer från ISTA+ SQLite...")}</p></div>`;
    const qs = sourceDb ? `?source_db=${encodeURIComponent(sourceDb)}` : "";
    const data = await fetchJson(`/api/ista/document/${encodeURIComponent(docId)}${qs}`);
    if (gen !== state.istaViewGen) return;
    if (data.title) setIstaTitle(null, data.title); else setIstaTitle(["Dokument", "Document", "Dokument"], ` ${docId}`);
    $("#ista-viewer-body").innerHTML = buildDocumentHtml(data);
    wireMediaClicks($("#ista-viewer-body"));
  }

  function updateSvgTransform() {
    const st = $("#svg-stage");
    if (st) st.style.transform = `translate(${state.svgX}px, ${state.svgY}px) scale(${state.svgScale})`;
  }

  window.addEventListener("mousemove", (e) => {
    if (!state.svgDragging) return;
    if ((e.buttons & 1) === 0) { state.svgDragging = false; return; }
    state.svgX = e.clientX - state.svgDragStart.x;
    state.svgY = e.clientY - state.svgDragStart.y;
    updateSvgTransform();
  });
  window.addEventListener("mouseup", () => { state.svgDragging = false; });

  function initSvgPanZoom() {
    const vp = $("#svg-viewport");
    if (!vp) return;
    vp.addEventListener("wheel", (e) => {
      if (e.deltaY === 0) return;
      e.preventDefault();
      state.svgScale = Math.max(0.4, Math.min(8, state.svgScale * (e.deltaY < 0 ? 1.15 : 0.87)));
      updateSvgTransform();
    }, { passive: false });
    vp.addEventListener("mousedown", (e) => {
      if (e.button !== 0) return;
      state.svgDragging = true;
      state.svgDragStart = { x: e.clientX - state.svgX, y: e.clientY - state.svgY };
    });
  }

  $("#btn-svg-zoom-in").addEventListener("click", () => { state.svgScale = Math.min(8, state.svgScale * 1.25); updateSvgTransform(); });
  $("#btn-svg-zoom-out").addEventListener("click", () => { state.svgScale = Math.max(0.4, state.svgScale * 0.8); updateSvgTransform(); });
  $("#btn-svg-reset").addEventListener("click", () => { state.svgScale = 1; state.svgX = 0; state.svgY = 0; updateSvgTransform(); });

  async function openIstaWiring(docId, sourceDb = "") {
    const gen = (state.istaViewGen = (state.istaViewGen || 0) + 1);
    setIstaTitle(["Wczytywanie schematu", "Loading wiring diagram", "Läser in kopplingsschema"], ` ${docId}...`);
    $("#ista-viewer-body").innerHTML = `<div class="empty-box"><p>${L("Eksportowanie schematu elektrycznego SSP...", "Exporting SSP wiring diagram...", "Exporterar SSP-kopplingsschema...")}</p></div>`;
    const qs = sourceDb ? `?source_db=${encodeURIComponent(sourceDb)}` : "";
    const data = await fetchJson(`/api/ista/wiring/${encodeURIComponent(docId)}${qs}`);
    if (gen !== state.istaViewGen) return;
    if (data.title) setIstaTitle(null, data.title); else setIstaTitle(["Schemat", "Wiring diagram", "Kopplingsschema"], ` ${docId}`);
    if (data.ok && data.svg_url) {
      $("#svg-controls").classList.remove("hidden");
      state.svgDragging = false;
      state.svgScale = 1;
      state.svgX = 0;
      state.svgY = 0;
      const allComps = (
        data.components
        || data.component_ids
        || [...(data.control_units || []), ...(data.fuses || []), ...(data.connectors || []), ...(data.splices || [])]
      );
      const comps = allComps.slice(0, 40);
      const hiddenComps = Math.max(0, allComps.length - comps.length);
      $("#ista-viewer-body").innerHTML = `
        <div class="svg-viewport" id="svg-viewport">
          <div class="svg-stage" id="svg-stage">
            <img src="${esc(data.svg_url)}" alt="${L("Schemat SSP", "SSP diagram", "SSP-schema")} ${esc(docId)}" draggable="false" />
          </div>
        </div>
        ${comps.length ? `<h3>${L("Komponenty na schemacie", "Components in the diagram", "Komponenter i schemat")}</h3><div style="display:flex;gap:5px;flex-wrap:wrap;">${comps.map((c) => `<span class="tag tag-neutral mono">${esc(c)}</span>`).join("")}${hiddenComps > 0 ? `<span class="tag tag-warn mono">+${hiddenComps} ${L("więcej", "more", "till")} (${L("łącznie", "total", "totalt")} ${allComps.length})</span>` : ""}</div>` : ""}
      `;
      initSvgPanZoom();
    } else {
      $("#svg-controls").classList.add("hidden");
      $("#ista-viewer-body").innerHTML = `<div class="empty-box"><p>Ten wpis nie zawiera warstwy graficznej SVG. ${esc(data.error || "")}</p></div>`;
    }
  }

  // ISTA viewer title: keep the label parts so a language switch can redraw it.
  function setIstaTitle(labels, suffix = "") {
    state.istaTitle = { labels, suffix };
    $("#ista-doc-title").textContent = labels ? `${L(...labels)}${suffix}` : suffix;
  }

  async function runIstaSearch() {
    const mode = $("#ista-mode").value;
    const q = ($("#ista-query").value || "").trim();
    const model = ($("#ista-model").value || "").trim();
    if (!q) return;

    const gen = (state.istaViewGen = (state.istaViewGen || 0) + 1);
    const listEl = $("#ista-results-list");
    const viewerEl = $("#ista-viewer-body");
    $("#svg-controls").classList.add("hidden");
    listEl.innerHTML = `<div class="empty-box"><p>${L("Przeszukiwanie lokalnej bazy ISTA+...", "Searching the local ISTA+ database...", "Söker i den lokala ISTA+-databasen...")}</p></div>`;

    if (mode === "vin") {
      const data = await fetchJson(`/api/ista/vin/${encodeURIComponent(q)}`);
      if (gen !== state.istaViewGen) return;
      const tci = data.type_code_info || {};
      $("#ista-results-count").textContent = data.ok ? "1" : "0";
      listEl.innerHTML = `<button class="list-row selected" type="button"><span class="list-row-title mono">${esc(q.toUpperCase())}</span><span class="list-row-sub">${esc(`${tci.chassis || ""} ${tci.model || data.manufacturer || ""}`.trim())}</span></button>`;
      setIstaTitle(["Dekoder VIN", "VIN decoder", "VIN-avkodare"], ` ${q.toUpperCase()}`);
      const flat = { ...data, ...tci };
      const rows = Object.entries(flat).filter(([k, v]) => k !== "ok" && v !== null && v !== "" && typeof v !== "object");
      viewerEl.innerHTML = renderKvTable(rows);
      return;
    }

    if (mode === "fault") {
      const data = await fetchJson(`/api/ista/fault/${encodeURIComponent(q)}?model=${encodeURIComponent(model)}`);
      if (gen !== state.istaViewGen) return;
      if (data.ok === false) {
        $("#ista-results-count").textContent = "0";
        listEl.innerHTML = `<div class="empty-box" style="color:var(--danger);"><p>${L("Błąd wyszukiwania błędu DTC:", "DTC search failed:", "Sökningen efter felkoden misslyckades:")} ${esc(data.error || L("nieznany błąd", "unknown error", "okänt fel"))}</p></div>`;
        return;
      }
      const docs = data.related_documents || data.documents || data.results || [];
      $("#ista-results-count").textContent = String(docs.length || (data.fault_matches || []).length);
      listEl.innerHTML = buildFaultHtml(data, false);
      wireDocOpenClicks(listEl);
      setIstaTitle(["Błąd DTC", "DTC", "Felkod"], ` ${q.toUpperCase()}`);
      viewerEl.innerHTML = docs.length
        ? `<div class="empty-box"><p>${Lspan("Znalezione dokumenty:", "Documents found:", "Hittade dokument:")} ${docs.length}. ${Lspan("Wybierz wpis po lewej, aby otworzyć instrukcję naprawy i ilustracje.", "Pick an entry on the left to open the repair instruction and illustrations.", "Välj en post till vänster för att öppna reparationsanvisningen och illustrationerna.")}</p></div>`
        : buildFaultHtml(data, false);
      return;
    }

    if (mode === "torques") {
      const data = await fetchJson(`/api/ista/torques?q=${encodeURIComponent(q)}&model=${encodeURIComponent(model)}`);
      if (gen !== state.istaViewGen) return;
      const isPartial = Boolean(data.partial_ok || data.partial);
      if (data.ok === false && !isPartial) {
        $("#ista-results-count").textContent = "0";
        listEl.innerHTML = `<div class="empty-box" style="color:var(--danger);"><p>${L("Błąd wyszukiwania specyfikacji:", "Specification search failed:", "Sökningen efter specifikationer misslyckades:")} ${esc(data.error || L("nieznany błąd", "unknown error", "okänt fel"))}</p></div>`;
        return;
      }
      const warnText = (Array.isArray(data.warnings) && data.warnings.length ? data.warnings.join(" | ") : "") || data.error || L("jedna z baz (momenty/płyny) zwróciła błąd", "one of the databases (torques/fluids) returned an error", "en av databaserna (moment/vätskor) returnerade ett fel");
      const partialBanner = isPartial
        ? `<div class="empty-box" style="color:var(--warn,#e0a030);margin-bottom:8px;padding:8px;"><p>${L("Wyniki częściowe:", "Partial results:", "Delvisa resultat:")} ${esc(warnText)}</p></div>`
        : "";
      const tItems = (Array.isArray(data.torques?.torques) && data.torques.torques.length ? data.torques.torques : null)
        || (Array.isArray(data.torques?.documents) && data.torques.documents.length ? data.torques.documents : null)
        || data.torques?.results || [];
      const fItems = (Array.isArray(data.fluids_and_specs?.specs) && data.fluids_and_specs.specs.length ? data.fluids_and_specs.specs : null)
        || (Array.isArray(data.fluids_and_specs?.results) && data.fluids_and_specs.results.length ? data.fluids_and_specs.results : null)
        || data.fluids_and_specs?.documents || [];
      const all = [...tItems.map((x) => ({ ...x, _cat: L("Moment", "Torque", "Åtdragningsmoment") })), ...fItems.map((x) => ({ ...x, _cat: L("Specyfikacja", "Specification", "Specifikation") }))];
      $("#ista-results-count").textContent = String(all.length);
      if (!all.length) {
        listEl.innerHTML = `${partialBanner}<div class="empty-box"><p>${L("Brak momentów dokręcania lub płynów dla zapytania", "No torques or fluids for the query", "Inga åtdragningsmoment eller vätskor för sökningen")} "${esc(q)}".</p></div>`;
        return;
      }
      listEl.innerHTML = partialBanner + all.map((it) => `
        <button class="list-row" type="button" data-open-doc="${esc(it.doc_id || it.id || "")}" data-open-kind="doc" data-source-db="${esc(it.source_db || "")}">
          <span class="list-row-title"><span class="tag tag-accent">${esc(it._cat)}</span> ${esc(it.title || it.component || it.parameter || it.doc_title || it.doc_id || "")}</span>
          <span class="list-row-sub">${esc((Array.isArray(it.torque_values) ? it.torque_values.join(", ") : it.torque) || it.value || it.snippet || it.validity || "")}</span>
        </button>
      `).join("");
      wireDocOpenClicks(listEl);
      setIstaTitle(["Momenty dokręcania", "Tightening torques", "Åtdragningsmoment"], ` (${q})`);
      viewerEl.innerHTML = `<div class="empty-box"><p>${L("Wybierz wpis po lewej, aby wyświetlić pełny dokument z momentami i ilustracjami.", "Pick an entry on the left to show the full document with torques and illustrations.", "Välj en post till vänster för att visa hela dokumentet med moment och illustrationer.")}</p></div>`;
      return;
    }

    const infoType = mode === "wiring" ? "SSP" : "";
    const data = await fetchJson(`/api/ista/search?q=${encodeURIComponent(q)}&info_type=${encodeURIComponent(infoType)}&model=${encodeURIComponent(model)}&limit=30`);
    if (gen !== state.istaViewGen) return;
    if (data.ok === false || (data._http_status && data._http_status >= 400)) {
      $("#ista-results-count").textContent = "0";
      listEl.innerHTML = `<div class="empty-box" style="color:var(--danger);"><p>${L("Błąd wyszukiwania w bazie ISTA+:", "ISTA+ database search failed:", "Sökningen i ISTA+-databasen misslyckades:")} ${esc(data.error || `HTTP ${data._http_status}`)}</p></div>`;
      return;
    }
    const rows = data.results || data.documents || data.matches || [];
    $("#ista-results-count").textContent = String(rows.length);
    if (!rows.length) {
      listEl.innerHTML = `<div class="empty-box"><p>${L("Brak dokumentów dla zapytania", "No documents for the query", "Inga dokument för sökningen")} "${esc(q)}".</p></div>`;
      return;
    }
    listEl.innerHTML = rows.map((d) => renderIstaDocRow(d, mode === "wiring", 140)).join("");
    wireDocOpenClicks(listEl);
  }

  $("#ista-search-form").addEventListener("submit", (e) => { e.preventDefault(); runIstaSearch(); });
  $$("[data-ista-q]").forEach((btn) => {
    btn.addEventListener("click", () => {
      $("#ista-mode").value = btn.dataset.istaM;
      $("#ista-query").value = btn.dataset.istaQ;
      runIstaSearch();
    });
  });

  // ------------------------------------------------------------------------
  // VIEW 3: PRECISION INSTRUMENTS & MULTI-SERIES CANVAS CHARTS
  // ------------------------------------------------------------------------
  const INSTRUMENTS = {
    "inst-rpm":   { label: "Obroty silnika", labelEn: "Engine RPM",   labelSv: "Motorvarvtal",  unit: "rpm",  min: 0,    max: 7500, warn: 6000, danger: 6700, cls: "" },
    "inst-speed": { label: "Prędkość",       labelEn: "Speed",        labelSv: "Hastighet",     unit: "km/h", min: 0,    max: 280,  warn: 220,  danger: 260,  cls: "zone-cyan" },
    "inst-boost": { label: "Doładowanie",    labelEn: "Boost",        labelSv: "Laddtryck",     unit: "bar",  min: -0.8, max: 2.2,  warn: 1.7,  danger: 2.0,  cls: "" },
    "inst-volt":  { label: "Napięcie KL30",  labelEn: "KL30 Voltage", labelSv: "KL30-spänning", unit: "V",    min: 10.0, max: 15.5, warnLow: 12.2, dangerLow: 11.8, cls: "zone-ok" },
    "inst-temp":  { label: "Temp. oleju",    labelEn: "Oil Temp",     labelSv: "Oljetemp.",     unit: "°C",   min: 40,   max: 140,  warn: 115,  danger: 128,  cls: "zone-warn" },
  };

  // Status label per zone. The zone shown is kept on the element (data-st), so a language switch
  // relabels what is on screen without storing or replaying any reading.
  function instStatusText(st) {
    if (st === "high") return L("WYSOKIE", "HIGH", "HÖG");
    if (st === "warn") return L("UWAGA", "WARNING", "VARNING");
    if (st === "low") return L("NISKIE", "LOW", "LÅG");
    if (st === "ok") return "OK";
    return "–";
  }

  function initInstruments() {
    Object.entries(INSTRUMENTS).forEach(([id, cfg]) => {
      const el = document.getElementById(id);
      if (!el) return;
      const labelEl = document.getElementById(`label-${id}`);
      const stEl = document.getElementById(`status-${id}`);
      if (labelEl && stEl) {
        // Already built: relabel in place, keep the reading and zone that are shown.
        labelEl.textContent = L(cfg.label, cfg.labelEn, cfg.labelSv);
        stEl.textContent = instStatusText(stEl.dataset.st || "");
        return;
      }
      el.innerHTML = `
        <div class="inst-head">
          <span id="label-${id}">${esc(L(cfg.label, cfg.labelEn, cfg.labelSv))}</span>
          <span class="mono" id="status-${id}" style="font-size:11.5px;color:var(--fg-muted);">–</span>
        </div>
        <div class="inst-reading">
          <span class="inst-num mono" id="val-${id}">–</span>
          <span class="inst-unit">${esc(cfg.unit)}</span>
        </div>
        <div class="inst-bar-track">
          <div class="inst-bar-fill ${cfg.cls}" id="bar-${id}"></div>
        </div>
        <div class="inst-scale mono">
          <span>${cfg.min}</span>
          <span>${cfg.max} ${esc(cfg.unit)}</span>
        </div>
      `;
    });
  }

  function updateInstrument(id, val, min, max, decimals = 0) {
    const cfg = INSTRUMENTS[id];
    const numEl = document.getElementById(`val-${id}`);
    const barEl = document.getElementById(`bar-${id}`);
    const stEl = document.getElementById(`status-${id}`);
    if (!cfg || !numEl || !barEl) return;
    if (val == null || Number.isNaN(Number(val))) {
      numEl.textContent = "–";
      barEl.style.width = "0%";
      if (stEl) { stEl.dataset.st = ""; stEl.textContent = "–"; }
      return;
    }
    const n = Number(val);
    const pct = Math.max(0, Math.min(100, ((n - min) / (max - min)) * 100));
    numEl.textContent = decimals > 0 ? n.toFixed(decimals) : String(Math.round(n));
    barEl.style.width = `${pct.toFixed(1)}%`;

    let zone = cfg.cls;
    let st = "ok";
    if (cfg.danger != null && n >= cfg.danger) { zone = "zone-danger"; st = "high"; }
    else if (cfg.warn != null && n >= cfg.warn) { zone = "zone-warn"; st = "warn"; }
    else if (cfg.dangerLow != null && n <= cfg.dangerLow) { zone = "zone-danger"; st = "low"; }
    else if (cfg.warnLow != null && n <= cfg.warnLow) { zone = "zone-warn"; st = "warn"; }

    barEl.className = `inst-bar-fill ${zone}`;
    if (stEl) { stEl.dataset.st = st; stEl.textContent = instStatusText(st); }
  }

  initInstruments();

  function pushTelemetryPoint(pt) {
    state.samples.push(pt);
    if (state.samples.length > 120) state.samples.shift();

    updateInstrument("inst-rpm", pt.rpm, 0, 7500, 0);
    updateInstrument("inst-speed", pt.speed, 0, 280, 0);
    updateInstrument("inst-boost", pt.boost, -0.8, 2.2, 2);
    updateInstrument("inst-volt", pt.volt, 10.0, 15.5, 2);
    updateInstrument("inst-temp", pt.oil, 40, 140, 0);

    if (pt.rpm != null && (state.peaks.rpm == null || pt.rpm > state.peaks.rpm)) state.peaks.rpm = pt.rpm;
    if (pt.speed != null && (state.peaks.speed == null || pt.speed > state.peaks.speed)) state.peaks.speed = pt.speed;
    if (pt.boost != null && (state.peaks.boost == null || pt.boost > state.peaks.boost)) state.peaks.boost = pt.boost;
    if (pt.oil != null && (state.peaks.oil == null || pt.oil > state.peaks.oil)) state.peaks.oil = pt.oil;
    if (pt.volt != null && pt.volt > 5 && (state.peaks.minVolt == null || pt.volt < state.peaks.minVolt)) state.peaks.minVolt = pt.volt;

    if (pt.speed != null) {
      if (pt.speed <= 1) {
        state.zero100StartTs = null;
        state.zero100Armed = true;
      } else if (state.zero100Armed && pt.speed > 3 && pt.speed < 100 && state.zero100StartTs == null) {
        state.zero100StartTs = pt.ts;
      } else if (pt.speed >= 100 && state.zero100StartTs != null) {
        const dt = pt.ts - state.zero100StartTs;
        if (dt > 1.5 && dt < 30 && (state.peaks.zero100 == null || dt < state.peaks.zero100)) state.peaks.zero100 = dt;
        state.zero100StartTs = null;
        state.zero100Armed = false;
      }
    }

    renderPeaks();
    $("#gauge-sample-meta").textContent = L(`${state.samples.length} próbek`, `${state.samples.length} samples`, `${state.samples.length} avläsningar`);

    drawAllCharts();
  }

  function drawChart(canvasId, seriesList) {
    const canvas = document.getElementById(canvasId);
    if (!canvas) return;
    const dpr = window.devicePixelRatio || 1;
    const rect = canvas.getBoundingClientRect();
    const w = Math.max(300, Math.floor(rect.width || 560));
    const h = 230;
    if (canvas.width !== w * dpr || canvas.height !== h * dpr) {
      canvas.width = w * dpr;
      canvas.height = h * dpr;
    }
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, w, h);

    // Subtle horizontal gridlines with axis ticks
    ctx.strokeStyle = cssVar("--border", "#1e1c30");
    ctx.lineWidth = 1;
    ctx.setLineDash([]);
    for (let i = 1; i <= 4; i++) {
      const y = Math.round((h / 5) * i) + 0.5;
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(w, y);
      ctx.stroke();
    }

    const pts = state.samples;
    if (pts.length < 2) {
      ctx.fillStyle = cssVar("--fg-muted", "#948db3");
      ctx.font = '13px "IBM Plex Sans", sans-serif';
      ctx.fillText(L("Oczekiwanie na próbki telemetrii (uruchom odczyt lub symulację biurkową).", "Waiting for telemetry samples (start a read or the desk simulation).", "Väntar på telemetriprover (starta en avläsning eller skrivbordssimuleringen)."), 16, h / 2);
      return;
    }

    const padX = 14;
    const padY = 16;
    const plotW = w - padX * 2 - 74; // space on right for direct current value readout
    const plotH = h - padY * 2;

    seriesList.forEach((s, sIdx) => {
      const hasAny = pts.some((p) => p[s.key] != null);
      if (!hasAny) return;

      // Break chart line across null gaps instead of interpolating across missing samples (#145)
      ctx.beginPath();
      ctx.setLineDash(s.dash || []);
      let inSegment = false;
      const tMin = Number(pts[0]?.ts || 0);
      const tMax = Number(pts[pts.length - 1]?.ts || 0);
      const tSpan = tMax - tMin;
      pts.forEach((p, idx) => {
        const v = p[s.key];
        if (v == null) {
          inSegment = false;
          return;
        }
        const frac = (tSpan > 0.001 && Number.isFinite(Number(p.ts)))
          ? Math.max(0, Math.min(1, (Number(p.ts) - tMin) / tSpan))
          : (idx / Math.max(1, pts.length - 1));
        const x = padX + frac * plotW;
        const norm = Math.max(0, Math.min(1, (v - s.min) / (s.max - s.min)));
        const y = padY + plotH * (1 - norm);
        if (!inSegment) {
          ctx.moveTo(x, y);
          inSegment = true;
        } else {
          ctx.lineTo(x, y);
        }
      });
      ctx.strokeStyle = s.color;
      ctx.lineWidth = 2;
      ctx.stroke();
      ctx.setLineDash([]);

      // Direct numeric readout on right margin: show "–" if latest sample is null (#145)
      const latestVal = pts[pts.length - 1][s.key];
      ctx.fillStyle = s.color;
      ctx.font = '600 11.5px "IBM Plex Mono", monospace';
      if (latestVal == null) {
        ctx.fillText("–", padX + plotW + 8, padY + 14 + sIdx * 20);
      } else {
        const formatted = s.decimals ? Number(latestVal).toFixed(s.decimals) : String(Math.round(Number(latestVal)));
        ctx.fillText(`${formatted} ${s.unit}`, padX + plotW + 8, padY + 14 + sIdx * 20);
      }
    });
  }

  // Chart colours follow the active theme tokens (Appearance panel).
  function cssVar(name, fallback) {
    const v = getComputedStyle(document.documentElement).getPropertyValue(name).trim();
    return v || fallback;
  }

  function drawAllCharts() {
    const cAccent = cssVar("--chart-rpm", "") || cssVar("--accent-hi", "#a78bfa");
    const cInfo = cssVar("--cyan", "#38bdf8");
    drawChart("chart-speed-rpm", [
      { key: "rpm",   min: 0, max: 7500, color: cAccent, unit: "rpm",  dash: [] },
      { key: "speed", min: 0, max: 280,  color: cInfo, unit: "km/h", dash: [6, 4] },
    ]);
    drawChart("chart-boost-temp", [
      { key: "boost",   min: -0.8, max: 2.2, color: cAccent, unit: "bar", decimals: 2, dash: [] },
      { key: "oil",     min: 40,   max: 140, color: cssVar("--warn", "#fbbf24"), unit: "°C",  decimals: 0, dash: [6, 4] },
      { key: "coolant", min: 40,   max: 140, color: cssVar("--ok", "#34d399"), unit: "°C",  decimals: 0, dash: [2, 3] },
    ]);
  }
  window.addEventListener("resize", drawAllCharts);

  async function loadTelemetryPresets() {
    const data = await fetchJson("/api/telemetry/presets");
    if (!data.ok) return;
    const sel = $("#gauge-preset");
    sel.innerHTML = "";
    const addGroup = (key, mapObj) => {
      const og = document.createElement("optgroup");
      og.dataset.group = key;
      og.label = presetGroupLabel(key);
      Object.entries(mapObj || {}).forEach(([k, v]) => {
        const opt = document.createElement("option");
        opt.value = k;
        opt.dataset.group = key;
        opt.textContent = presetOptionLabel(k, v);
        og.appendChild(opt);
      });
      sel.appendChild(og);
    };
    state.presetData = data;
    addGroup("gauge", data.gauge_presets);
    addGroup("bridge", data.bridge_presets);
  }

  function presetOptionLabel(k, v) {
    const name = v.name_i18n?.[state.lang] || v.name;
    if (name) return name;
    const desc = v.description_i18n?.[state.lang] || v.description || "";
    return `${k} (${desc.slice(0, 52)})`;
  }

  function presetGroupLabel(key) {
    return key === "gauge"
      ? L("Zestawy szybkich wskaźników (Read-Only)", "Quick gauge sets (read-only)", "Snabba mätaruppsättningar (skrivskyddade)")
      : L("Presety EDIABAS mostka", "Bridge EDIABAS presets", "Bryggans EDIABAS-förval");
  }

  function stopDemoMode() {
    if (state.demoTimer) {
      clearInterval(state.demoTimer);
      state.demoTimer = null;
      // Simulated readings are not left on the gauges once the simulation stops.
      Object.keys(INSTRUMENTS).forEach((id) => updateInstrument(id, null, 0, 1));
      $("#btn-gauge-demo").textContent = L("Symulacja biurkowa", "Desk Simulation", "Skrivbordssimulering");
    }
  }

  // Shown while live polling waits for its first sample; stopLivePolling turns it back into the idle hint.
  function liveWaitHtml() {
    return `<div class="empty-box" data-live-wait><p>${Lspan("Oczekiwanie na odczyt live…", "Waiting for a live reading…", "Väntar på live-avläsning…")}</p></div>`;
  }

  function emptyTelemetryHtml() {
    return `<div class="empty-box"><p data-i18n="empty_telemetry">${esc(UI_I18N[state.lang]?.empty_telemetry || UI_I18N.pl.empty_telemetry)}</p></div>`;
  }

  function resetTelemetryBuffer(newMode, force = false) {
    // Every start of a source (demo, live, another vehicle) clears the gauges, so nothing from
    // before is shown as current until a new sample arrives.
    Object.keys(INSTRUMENTS).forEach((id) => updateInstrument(id, null, 0, 1));
    if (force || (state.telemetryMode && state.telemetryMode !== newMode)) {
      state.samples = [];
      resetPeaks();
      // Raw readings of the previous source or vehicle are not shown under the new one. A latched bus
      // stays explained until polling is started again.
      // Rendered now, so it is in the current language.
      // While live polling is on (possibly paused), a neutral wait replaces the idle "start a read" hint.
      $("#raw-readings-grid").innerHTML = state.liveLatch
        ? liveErrorHtml(state.liveLatch)
        : (state.pollingActive && newMode === "live" ? liveWaitHtml() : emptyTelemetryHtml());
      $("#gauge-sample-meta").textContent = L("0 próbek", "0 samples", "0 avläsningar");
      drawAllCharts();
    }
    state.telemetryMode = newMode;
  }

  function toggleDemoMode() {
    if (state.demoTimer) {
      stopDemoMode();
      return;
    }
    stopLivePolling();
    resetTelemetryBuffer("demo");
    state.demoTick = 0;
    $("#btn-gauge-demo").textContent = L("Zatrzymaj symulację", "Stop Simulation", "Stoppa simulering");
    state.demoTimer = setInterval(() => {
      state.demoTick += 1;
      const t = state.demoTick;
      const phase = t % 85;
      let speed = 0;
      let rpm = 780;
      let boost = -0.55;
      let gear = "D1";
      if (phase < 8) {
        speed = 0; rpm = 780 + Math.sin(phase) * 18; boost = -0.55; gear = "N";
      } else if (phase < 24) {
        const p = (phase - 8) / 16;
        speed = p * 58; rpm = 1800 + p * 4900; boost = 0.25 + p * 1.4; gear = "D1";
      } else if (phase < 42) {
        const p = (phase - 24) / 18;
        speed = 58 + p * 54; rpm = 4100 + p * 2700; boost = 1.1 + p * 0.62; gear = "D2";
      } else if (phase < 62) {
        const p = (phase - 42) / 20;
        speed = 112 + p * 58; rpm = 4500 + p * 2150; boost = 1.2 + Math.sin(p * 3) * 0.35; gear = "D3";
      } else {
        const p = (phase - 62) / 23;
        speed = Math.max(0, 170 * (1 - p)); rpm = Math.max(810, 4800 * (1 - p * 0.8)); boost = -0.62; gear = p > 0.7 ? "D2" : "D4";
      }
      const oil = 94 + Math.min(18, speed * 0.08 + Math.sin(t / 12) * 1.5);
      const coolant = 89 + Math.sin(t / 15) * 1.6;
      const volt = 14.26 + Math.sin(t / 7) * 0.12;
      pushTelemetryPoint({ ts: Date.now() / 1000, rpm, speed, boost, volt, oil, coolant });

      const rows = [
        [L("Źródło", "Source", "Källa"), L("Symulacja biurkowa (0 pakietów na magistrali)", "Desk Simulation (0 bus packets)", "Skrivbordssimulering (0 paket på bussen)")],
        [L("Bieg (ZF 8HP)", "Gear (ZF 8HP)", "Växel (ZF 8HP)"), gear],
        [L("Obroty silnika", "Engine RPM", "Motorvarvtal"), `${Math.round(rpm)} rpm`],
        [L("Prędkość", "Speed", "Hastighet"), `${Math.round(speed)} km/h`],
        [L("Doładowanie", "Boost Pressure", "Laddtryck"), `${boost.toFixed(2)} bar`],
        [L("Temperatura oleju / cieczy", "Oil / Coolant Temp", "Olje-/kylvätsketemp."), `${oil.toFixed(1)} °C / ${coolant.toFixed(1)} °C`],
        [L("Napięcie KL30", "KL30 Voltage", "KL30-spänning"), `${volt.toFixed(2)} V`],
      ];
      $("#raw-readings-grid").innerHTML = renderKvTable(rows);
    }, 220);
  }

  // Tracks the vehicle context that live telemetry belongs to: the UI server instance plus the
  // arbiter's context generation (which restarts from zero with the server). Returns "unknown" without
  // a generation, "first" for the first one seen, "stale" for an older generation of the same instance,
  // "new" for a newer generation or a confirmed switch of instance, "same" otherwise, and "pending"
  // while the running instance is unconfirmed.
  // A random instance id says which server sent something, not which one is running now: an event or
  // sample from another instance may be a late one from a server that has already been replaced. It
  // marks the instance as unconfirmed: until a fresh /api/state answer (confirmed) says which server runs,
  // every snapshot, sample and cached redraw is shown as unknown and nothing is cached.
  function noteLiveContext(instance, gen, confirmed = false) {
    if (!Number.isInteger(gen)) return state.liveCtxPending && !confirmed ? "pending" : "unknown";
    const inst = typeof instance === "string" ? instance : "";
    if (state.liveCtxGen === null) {
      state.liveCtxGen = gen;
      state.liveCtxInstance = inst;
      return "first";
    }
    if (confirmed) {
      state.liveCtxPending = false;
    } else if (inst !== state.liveCtxInstance) {
      state.liveCtxPending = true;
      requestInstanceConfirm();
      return "pending";
    }
    if (state.liveCtxPending) return "pending";
    if (inst !== state.liveCtxInstance) {
      state.liveCtxGen = gen;
      state.liveCtxInstance = inst;
      return "new";
    }
    if (gen < state.liveCtxGen) return "stale";
    if (gen > state.liveCtxGen) {
      state.liveCtxGen = gen;
      return "new";
    }
    return "same";
  }

  // Live gauges and the raw readings show "–" while the running server instance is unconfirmed (a latch
  // message stays; the desk simulation does not use server readings).
  function maskLiveGauges() {
    // A desk simulation, running or stopped, keeps its labelled table and instruments.
    if (state.demoTimer || state.telemetryMode === "demo") return;
    updateInstrument("inst-rpm", null, 0, 7500, 0);
    updateInstrument("inst-speed", null, 0, 280, 0);
    updateInstrument("inst-boost", null, -0.8, 2.2, 2);
    updateInstrument("inst-volt", null, 10.0, 15.5, 2);
    updateInstrument("inst-temp", null, 40, 140, 0);
    if (!state.liveLatch) $("#raw-readings-grid").innerHTML = state.pollingActive ? liveWaitHtml() : emptyTelemetryHtml();
  }

  function scheduleConfirmRetry(ms) {
    clearTimeout(state.liveCtxRetryTimer);
    state.liveCtxRetryTimer = setTimeout(() => {
      state.liveCtxRetryTimer = null;
      if (state.liveCtxPending) requestInstanceConfirm();
    }, ms);
  }

  // Asks the running server which instance it is (one request at a time, 5 s timeout, one retry timer).
  // The answer only confirms identity and generation; its body is never shown, because /api/state and
  // the stream are built independently and either may be older. The view stays unknown until the next
  // state event from the confirmed instance (sent on change and as a heartbeat; none while the stream
  // is down). An answer that is incomplete, or contradicted by an event or sample from another instance
  // received while it was in flight, is asked again. A confirmation also invalidates every live sample
  // requested before it.
  function requestInstanceConfirm() {
    if (state.liveCtxConfirming) return;
    state.liveCtxConfirming = true;
    clearTimeout(state.liveCtxRetryTimer);
    state.liveCtxRetryTimer = null;
    maskLiveGauges();
    // Header, safety view and DME settings of the cached snapshot are shown as unknown too.
    if (state.latest) applyStateSnapshot(state.latest);
    // Every instance seen while the request is in flight, with the highest generation seen for it, so a
    // later event cannot hide an earlier one and an older answer cannot move the generation backwards.
    const seenDuring = new Map();
    state.liveCtxSeenDuring = seenDuring;
    const ac = new AbortController();
    const timer = setTimeout(() => ac.abort(), 5000);
    fetchJson("/api/state", { signal: ac.signal }).then((snap) => {
      clearTimeout(timer);
      state.liveCtxConfirming = false;
      const inst = snap?.ui_instance;
      const gen = snap?.arbiter?.vehicle_context_generation;
      const valid = Boolean(snap && snap.ok && typeof inst === "string" && inst && Number.isInteger(gen));
      if (state.liveCtxSeenDuring === seenDuring) state.liveCtxSeenDuring = null;
      const contradicted = valid && [...seenDuring].some(([other, seenGen]) => other !== inst || seenGen > gen);
      if (!valid || contradicted) {
        if (state.liveCtxPending) scheduleConfirmRetry(valid ? 0 : 2000);
        return;
      }
      state.liveCtxEpoch += 1;
      state.liveCtxAwaitFresh = true;
      const change = noteLiveContext(inst, gen, true);
      if (change === "new" && state.telemetryMode === "live") resetTelemetryBuffer("live", true);
    });
  }

  // Read-only check used while the SSE stream is down: is this context behind the one already shown?
  // Records which server instances sent events or samples while a confirmation is in flight.
  function noteSeenInstance(instance, gen) {
    const seen = state.liveCtxSeenDuring;
    if (typeof instance !== "string" || !instance || !seen) return;
    const g = Number.isInteger(gen) ? gen : -1;
    if (!seen.has(instance) || g > seen.get(instance)) seen.set(instance, g);
  }

  function liveContextBehind(instance, gen) {
    if (state.liveCtxGen === null) return false;
    const inst = typeof instance === "string" ? instance : "";
    if (inst !== state.liveCtxInstance) return true;
    return Number.isInteger(gen) && gen < state.liveCtxGen;
  }

  // Error box for a failed live read (no readings), relabelled on a language switch when localized.
  function liveErrorHtml(data) {
    const ei = data.error_i18n;
    const errHtml = ei && [ei.pl, ei.en, ei.sv].every((t) => typeof t === "string" && t.trim())
      ? Lspan(ei.pl, ei.en, ei.sv)
      : esc(data.error || L("Błąd odczytu EDIABAS.", "EDIABAS read error.", "EDIABAS-läsfel."));
    return `<div class="empty-box" style="color:var(--danger);"><p>${errHtml}</p></div>`;
  }

  // A latched bus stops polling and keeps its explanation in the raw readings panel.
  function showLiveLatch(data) {
    stopLivePolling();
    state.liveLatch = { error: data.error, error_i18n: data.error_i18n };
    $("#raw-readings-grid").innerHTML = liveErrorHtml(state.liveLatch);
  }

  async function pollLiveOnce(expectedGen) {
    const myGen = expectedGen ?? (state.pollingGen || 0);
    if (!state.pollingActive || myGen !== state.pollingGen) return;
    if (state.pollingInFlight && state.pollingInFlightGen === myGen) return;
    state.pollingInFlight = true;
    state.pollingInFlightGen = myGen;
    let ac = null;
    let pollStartMs = null;
    try {
      // Until a fresh state event follows a confirmation, the cached shield may be another server's.
      if (!state.liveCtxAwaitFresh && state.latest?.shield && !state.latest.shield.live_polling_allowed) {
        showPollingPause(state.latest.shield);
        return;
      }
      pollStartMs = Date.now();
      const preset = $("#gauge-preset").value || "cockpit_sport_gauges";
      ac = new AbortController();
      state.pollingAbort = ac;
      const dispatchInstance = state.liveCtxInstance;
      const dispatchEpoch = state.liveCtxEpoch;
      const dispatchCtx = `${dispatchInstance}:${state.liveCtxGen}`;
      const data = await fetchJson("/api/live/sample", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ preset }),
        signal: ac.signal,
      });
      if (ac.signal.aborted || !state.pollingActive || myGen !== state.pollingGen) return;
      noteSeenInstance(data.ui_instance, data.vehicle_context_generation);
      // A sample requested before the latest confirmation may predate a latch or a restart: it is not
      // shown. A latched bus still stops polling. Its context still counts: another instance starts a
      // new confirmation, and a newer generation from the confirmed instance (this poll's own
      // discovery) retires the older context and its history.
      if (dispatchEpoch !== state.liveCtxEpoch) {
        if (data.bus_latched_unresolved) showLiveLatch(data);
        const g = data.vehicle_context_generation;
        if (typeof data.ui_instance === "string" && data.ui_instance && Number.isInteger(g)
            && noteLiveContext(data.ui_instance, g) === "new") {
          resetTelemetryBuffer("live", true);
          if (state.latest) applyStateSnapshot(state.latest);
        }
        return;
      }
      // A sample read under an older vehicle context than the one already shown is discarded. A newer
      // context (another vehicle or target, this poll's own discovery or a restarted server) clears the
      // previous context's samples, peaks and timing first, so charts and CSV never mix vehicles.
      // A response from another server instance is never adopted here: noteLiveContext drops it and asks
      // /api/state which instance is running. One that arrives after such a switch is dropped as well.
      // A latched bus is bus-wide: it stops polling whichever context the answer belongs to, and a latch
      // from another instance still masks the current view and asks which instance is running.
      if (typeof data.ui_instance === "string" && data.ui_instance !== state.liveCtxInstance
          && dispatchInstance !== state.liveCtxInstance) {
        if (data.bus_latched_unresolved) {
          showLiveLatch(data);
          noteLiveContext(data.ui_instance, data.vehicle_context_generation);
        }
        return;
      }
      const respCtx = noteLiveContext(data.ui_instance, data.vehicle_context_generation);
      if (respCtx === "stale") {
        if (data.bus_latched_unresolved) showLiveLatch(data);
        return;
      }
      // While the running instance is being confirmed no sample is shown; a latched bus still stops polling.
      if (respCtx === "pending") {
        if (data.bus_latched_unresolved) showLiveLatch(data);
        return;
      }
      // A response without a context (a yield or an error) that arrives after the context changed
      // belongs to the previous context: it may not pause or clear the new one. A latched bus still stops.
      if (respCtx === "unknown" && dispatchCtx !== `${state.liveCtxInstance}:${state.liveCtxGen}`) {
        if (data.bus_latched_unresolved) {
          // The latch is bus-wide: say why polling stopped, without showing any readings.
          showLiveLatch(data);
        }
        return;
      }
      if (respCtx === "new") {
        resetTelemetryBuffer("live", true);
        // The cached snapshot now describes an older context: show its vehicle details as unknown.
        if (state.latest) applyStateSnapshot(state.latest);
      }
      if (data.error_code === "ERR_AI_PRIORITY_YIELD") {
        const blocked = data.shield && data.shield.live_polling_allowed === false;
        showPollingPause(blocked ? data.shield : data.error);
        return;
      }
      if (!data.ok) {
        // Clear current live gauge displays so stale values never masquerade as live readings after error (#288)
        updateInstrument("inst-rpm", null, 0, 7500, 0);
        updateInstrument("inst-speed", null, 0, 280, 0);
        updateInstrument("inst-boost", null, -0.8, 2.2, 2);
        updateInstrument("inst-volt", null, 10.0, 15.5, 2);
        updateInstrument("inst-temp", null, 40, 140, 0);
        if (data.bus_latched_unresolved) showLiveLatch(data);
        else $("#raw-readings-grid").innerHTML = liveErrorHtml(data);
        return;
      }
      state.pollingYielded = false;
      $("#yield-banner").classList.add("hidden");

      const sc = data.scalars || {};
      const findObjFiltered = (hints, excludeHints = []) => {
        for (const h of hints) {
          for (const [k, obj] of Object.entries(sc)) {
            const kl = k.toLowerCase();
            const keyL = String(obj?.key || "").toLowerCase();
            if (excludeHints.some((ex) => kl.includes(ex) || keyL.includes(ex))) continue;
            if (
              kl.includes(h) &&
              obj?.ok &&
              obj.value != null &&
              typeof obj.value !== "boolean" &&
              String(obj.value).trim() !== "" &&
              Number.isFinite(Number(obj.value))
            ) return obj;
          }
        }
        return null;
      };
      // Prefer explicit KL30/UBATT before generic IBS, excluding recharge/HV channels (#286)
      const kl30Obj = findObjFiltered(
        ["kl30", "klemme_30", "klemme30", "ubatt", "u_batt", "volt", "spannung", "ibs"],
        ["hv", "hochvolt", "traction", "traktion", "sme", "eme", "cell", "zell", "pack", "recharge", "charge", "lade", "soc", "soh"],
      );
      const kl30Val = (kl30Obj && Number(kl30Obj.value) <= 30.0) ? Number(kl30Obj.value) : null;
      // Engine oil temperature only (exclude ATF, gearbox, and oil pressure, #17, #283)
      const engineOilObj = findObjFiltered(
        ["oil_c", "oil_temp", "oel_temp", "itoel", "oil", "oel"],
        ["atf", "getriebe", "trans", "gear", "egs", "press", "druck", "level", "stand", "qual"],
      );
      const engineOilVal = engineOilObj ? Number(engineOilObj.value) : null;
      // Engine RPM only (exclude gearbox input/output/turbine RPM, #282)
      const rpmObj = findObjFiltered(
        ["engine_rpm", "inmot", "rpm", "drehzahl"],
        ["input", "output", "io_", "gear", "trans", "atf", "turb", "wheel", "rad", "abtrieb", "einausgang"],
      );
      const rpmVal = rpmObj ? Number(rpmObj.value) : null;
      // Vehicle speed only (exclude individual wheel speeds, #284) + unit normalization m/s -> km/h (#285)
      const speedObj = findObjFiltered(
        ["v_fzg", "vehicle_speed", "speed", "geschw"],
        ["wheel", "rad", "fl", "fr", "rl", "rr", "fan", "luefter"],
      );
      let speedKmh = null;
      if (speedObj) {
        const rawSpd = Number(speedObj.value);
        const uSpd = String(speedObj.unit || "").trim().toLowerCase();
        speedKmh = (uSpd === "m/s" || uSpd === "mps") ? rawSpd * 3.6 : (uSpd === "mph" ? rawSpd * 1.60934 : rawSpd);
      }
      // Actual boost only (exclude boost_target / soll, #281) + unit normalization kPa/hPa/mbar -> bar (#285)
      const boostObj = findObjFiltered(
        ["boost_actual", "boost", "lade"],
        ["target", "soll", "setpoint", "desired", "wunsch", "req"],
      );
      let boostBar = null;
      if (boostObj) {
        const rawB = Number(boostObj.value);
        const uB = String(boostObj.unit || "").trim().toLowerCase();
        const kB = String(boostObj.key || "").trim().toUpperCase();
        if (uB === "hpa" || uB === "mbar") {
          boostBar = (kB.includes("LADEDRUCK") || kB.includes("ABS"))
            ? (rawB - 1013.25) / 1000.0
            : rawB / 1000.0;
        } else if (uB === "kpa") {
          boostBar = (kB.includes("LADEDRUCK") || kB.includes("ABS"))
            ? (rawB - 101.325) / 100.0
            : rawB / 100.0;
        } else if (uB === "psi") {
          boostBar = rawB * 0.0689476;
        } else {
          boostBar = rawB;
        }
      }
      const coolantObj = findObjFiltered(["coolant", "itkum", "kuehl"], ["press", "druck", "level", "pump"]);
      const coolantVal = coolantObj ? Number(coolantObj.value) : null;
      // Preserve all extra scalar channels in point for dynamic CSV export (#294)
      const extraScalars = {};
      for (const [k, obj] of Object.entries(sc)) {
        if (obj?.ok && obj.value != null) extraScalars[k] = obj.value;
      }
      pushTelemetryPoint({
        ts: data.ts || Date.now() / 1000,
        rpm: rpmVal,
        speed: speedKmh,
        boost: boostBar,
        volt: kl30Val,
        oil: engineOilVal,
        coolant: coolantVal,
        extras: extraScalars,
      });

      $("#raw-readings-grid").innerHTML = `
        <table class="grid-table">
          <thead><tr><th>${L("Parametr", "Parameter", "Parameter")}</th><th>${L("Klucz EDIABAS", "EDIABAS key", "EDIABAS-nyckel")}</th><th>${L("Wartość", "Value", "Värde")}</th></tr></thead>
          <tbody>
            ${Object.entries(sc).map(([label, obj]) => {
              const hasVal = obj?.ok && obj.value != null;
              const dispVal = hasVal
                ? (typeof obj.value === "number" ? `${obj.value.toFixed(2)} ${esc(obj.unit || "")}` : `${esc(String(obj.value))} ${esc(obj.unit || "")}`)
                : esc(obj?.error || "–");
              return `
              <tr>
                <td>${esc(label)}</td>
                <td class="mono" style="color:var(--fg-muted);">${esc(obj?.key || "")}</td>
                <td class="mono">${dispVal}</td>
              </tr>`;
            }).join("")}
          </tbody>
        </table>
      `;
    } finally {
      if (state.pollingInFlightGen === myGen) {
        state.pollingInFlight = false;
      }
      if (ac && state.pollingAbort === ac) {
        state.pollingAbort = null;
      }
      if (state.pollingActive && myGen === state.pollingGen && (!ac || !ac.signal.aborted)) {
        const intervalMs = Math.max(400, Number($("#gauge-interval").value || 1000));
        const elapsedMs = typeof pollStartMs === "number" ? (Date.now() - pollStartMs) : 0;
        const delayMs = Math.max(50, intervalMs - elapsedMs);
        state.pollingTimer = setTimeout(() => pollLiveOnce(myGen), delayMs);
      }
    }
  }

  function startLivePolling() {
    stopDemoMode();
    stopLivePolling();
    // A previous latch notice is replaced on restart; same-vehicle history stays.
    const hadLatch = Boolean(state.liveLatch);
    state.liveLatch = null;
    resetTelemetryBuffer("live");
    if (hadLatch || $('#raw-readings-grid [data-i18n="empty_telemetry"]')) {
      // Polling is on (possibly paused): a neutral wait, not the idle "start a read" instruction.
      // Real readings are kept; only a latch notice or the idle hint is replaced.
      // Written after the mode reset, so a reset from another mode cannot replace it.
      $("#raw-readings-grid").innerHTML = liveWaitHtml();
    }
    setMode("live");
    state.pollingGen = (state.pollingGen || 0) + 1;
    state.pollingActive = true;
    $("#btn-gauge-start").classList.add("hidden");
    $("#btn-gauge-stop").classList.remove("hidden");
    pollLiveOnce(state.pollingGen);
  }

  // Cancel the current poll generation: the timer is cleared, the in-flight request is aborted and
  // a late response fails the generation check in pollLiveOnce.
  function cancelLivePoll() {
    if (state.pollingTimer) {
      clearTimeout(state.pollingTimer);
      state.pollingTimer = null;
    }
    if (state.pollingAbort) {
      try { state.pollingAbort.abort(); } catch (_) {}
      state.pollingAbort = null;
    }
    state.pollingGen = (state.pollingGen || 0) + 1;
  }

  function stopLivePolling() {
    cancelLivePoll();
    state.pollingActive = false;
    state.pollingYielded = false;
    $("#btn-gauge-start").classList.remove("hidden");
    $("#btn-gauge-stop").classList.add("hidden");
    $("#yield-banner").classList.add("hidden");
    // A wait for a sample that can no longer arrive goes back to the idle hint; readings and errors stay.
    if ($("#raw-readings-grid [data-live-wait]")) $("#raw-readings-grid").innerHTML = emptyTelemetryHtml();
  }

  // Start a new poll generation while polling stays on. Unlike startLivePolling it does not change
  // the view.
  function restartLivePolling() {
    cancelLivePoll();
    pollLiveOnce(state.pollingGen);
  }

  $("#btn-gauge-start").addEventListener("click", startLivePolling);
  $("#btn-gauge-stop").addEventListener("click", stopLivePolling);
  $("#btn-gauge-demo").addEventListener("click", toggleDemoMode);
  $("#btn-gauge-reset").addEventListener("click", () => {
    // Reset ONLY peak statistics; keep sample history intact for chart & CSV export (#293)
    resetPeaks();
  });
  $("#btn-gauge-csv").addEventListener("click", () => {
    if (!state.samples.length) return;
    const baseCols = ["timestamp", "rpm", "speed_kmh", "boost_bar", "voltage_v", "oil_c", "coolant_c"];
    const extraKeys = [];
    const seenExtra = new Set(baseCols);
    state.samples.forEach((p) => {
      if (p && p.extras && typeof p.extras === "object") {
        Object.keys(p.extras).forEach((k) => {
          if (!seenExtra.has(k)) { seenExtra.add(k); extraKeys.push(k); }
        });
      }
    });
    const csvCell = (v) => {
      if (v == null) return "";
      const s = String(v);
      return (s.includes(",") || s.includes('"') || s.includes("\n")) ? `"${s.replace(/"/g, '""')}"` : s;
    };
    const header = [...baseCols, ...extraKeys].map(csvCell).join(",") + "\n";
    const rows = state.samples.map((p) => {
      const baseVals = [p.ts, p.rpm ?? "", p.speed ?? "", p.boost ?? "", p.volt ?? "", p.oil ?? "", p.coolant ?? ""];
      const extVals = extraKeys.map((k) => (p.extras && p.extras[k] != null ? p.extras[k] : ""));
      return [...baseVals, ...extVals].map(csvCell).join(",");
    }).join("\n");
    const blob = new Blob([header + rows], { type: "text/csv;charset=utf-8" });
    const objUrl = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = objUrl;
    a.download = `bmw_bridge_telemetry_${Date.now()}.csv`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(objUrl), 2000);
  });

  // ------------------------------------------------------------------------
  // VIEW 4: E-SYS OFFLINE EXPLORER
  // ------------------------------------------------------------------------
  async function loadEsysOverview() {
    const gen = (state.esysOverviewGen = (state.esysOverviewGen || 0) + 1);
    const data = await fetchJson("/api/esys/overview");
    if (gen !== state.esysOverviewGen) return;
    if (!data.ok) return;
    state.esysLoaded = true;
    state.esysData = data;
    renderSvtTree(data.latest_svt);
    renderCheatSheets(data.cheatsheets);
    renderOcm(data.opencafdmap);
    renderFilesList(data.backups || [], data.exports || []);
    renderDictionaries(data.dictionaries || {}, "");
  }

  function renderSvtTree(svt) {
    const el = $("#svt-tree-container");
    if (!svt || !svt.ecus || !svt.ecus.length) {
      $("#svt-source").textContent = L("Brak pliku SVT", "No SVT file", "Ingen SVT-fil");
      el.innerHTML = `<div class="empty-box"><p>${L("Wykonaj kopię zapasową pojazdu przez MCP (vehicle_snapshot_backup), aby wyświetlić drzewo modułów SVT.", "Back up the vehicle via MCP (vehicle_snapshot_backup) to show the SVT module tree.", "Säkerhetskopiera bilen via MCP (vehicle_snapshot_backup) för att visa SVT-trädet med styrdon.")}</p></div>`;
      return;
    }
    $("#svt-source").textContent = svt.source || "SVT XML";
    el.innerHTML = `
      <div class="table-scroll">
        <table class="grid-table">
          <thead><tr><th>${L("Adres", "Address", "Adress")}</th><th>${L("Sterownik", "ECU", "Styrdon")}</th><th>${L("Opis", "Description", "Beskrivning")}</th><th>${L("Pliki SWE / CAFD", "SWE / CAFD files", "SWE-/CAFD-filer")}</th></tr></thead>
          <tbody>
            ${svt.ecus.map((e) => {
              const allSwes = e.swes || e.standard_svk || [];
              const hiddenCount = Math.max(0, allSwes.length - 8);
              const sweHtml = allSwes.slice(0, 8).map((s) => `<span class="tag tag-neutral" style="margin:1px;">${esc(typeof s === "string" ? s : `${s.process_class || ""}_${s.id || ""}`)}</span>`).join(" ")
                + (hiddenCount > 0 ? ` <span class="tag tag-warn" style="margin:1px;">+${hiddenCount} ${L("więcej", "more", "till")}</span>` : "");
              return `
              <tr>
                <td class="mono" style="color:var(--accent-hi);font-weight:600;">${esc(e.diag_hex || e.diag_addr_hex || e.diag_address || "")}</td>
                <td style="font-weight:600;">${esc(e.base_variant || e.name || "")}</td>
                <td>${esc(e.description || "")}</td>
                <td class="mono" style="font-size:11.5px;">${sweHtml}</td>
              </tr>
            `;
            }).join("")}
          </tbody>
        </table>
      </div>
    `;
  }

  function renderCheatSheets(cs) {
    state.csLast = cs; // last shown result (incl. search), reused on language switch
    const el = $("#cs-list-container");
    if (cs && cs.ok === false) {
      el.innerHTML = `<div class="empty-box" style="color:var(--danger);"><p>${L("Błąd wyszukiwania Cheat Sheets:", "Cheat sheet search failed:", "Sökningen i cheat sheets misslyckades:")} ${esc(cs.error || L("niepoprawny filtr", "invalid filter", "ogiltigt filter"))}</p></div>`;
      return;
    }
    const entries = cs?.entries || cs?.matches || [];
    if (!entries.length) {
      el.innerHTML = `<div class="empty-box"><p>${L("Brak pasujących wpisów w plikach Cheat Sheets XML.", "No matching entries in the cheat sheet XML files.", "Inga matchande poster i cheat sheet-XML-filerna.")}</p></div>`;
      return;
    }
    el.innerHTML = `
      <table class="grid-table">
        <thead><tr><th>${esc(L("ECU i CAFD", "ECU & CAFD", "Styrdon och CAFD"))}</th><th>${esc(L("Opis kodowania", "Coding Description", "Kodningsbeskrivning"))}</th><th>${esc(L("Źródło", "Source", "Källa"))}</th><th>${esc(L("Parametry FDL", "FDL Parameters", "FDL-parametrar"))}</th></tr></thead>
        <tbody>
          ${entries.slice(0, 150).map((e) => `
            <tr>
              <td class="mono"><span class="tag tag-accent">${esc(e.ecu_name || e.ecu || "ECU")}</span>${e.incomplete ? ` <span class="tag tag-warn" title="${esc(L(`Pominięto ${e.skipped_functions_count || 1} funkcji`, `Skipped ${e.skipped_functions_count || 1} functions`, `${e.skipped_functions_count || 1} funktioner hoppades över`))}">${esc(L("Niepełny", "Incomplete", "Ofullständig"))}</span>` : ""}<div style="font-size:11.5px;color:var(--fg-muted);margin-top:3px;">${esc(e.cafd_id || e.caf_id || "")}</div></td>
              <td style="font-weight:500;">${esc(e.description || e.name || "")}</td>
              <td style="font-size:12px;color:var(--fg-secondary);">${esc(e.author || "")}<div class="mono" style="font-size:11px;color:var(--fg-muted);">${esc(e.source_file || e.file || "")}</div></td>
              <td class="mono" style="font-size:11.5px;">${(e.patches || []).slice(0, 4).map((p) => `${esc(p.function_name || p.function || p.did_hex || "")} = ${esc(p.option_name || p.value_hex || p.value || "")}`).join("<br/>")}</td>
            </tr>
          `).join("")}
        </tbody>
      </table>
    `;
  }

  $("#cs-search-form").addEventListener("submit", async (e) => {
    e.preventDefault();
    const gen = ++state.csSearchGen;
    const q = ($("#cs-query").value || "").trim();
    const caf = ($("#cs-caf").value || "").trim();
    const res = await fetchJson(`/api/esys/cheatsheets?q=${encodeURIComponent(q)}&caf_id=${encodeURIComponent(caf)}&limit=150`);
    if (gen !== state.csSearchGen) return;
    renderCheatSheets(res);
  });

  function renderOcm(ocm) {
    const sum = ocm?.summary || {};
    const custom = ocm?.custom_names?.entries || [];
    $("#ocm-badge").textContent = sum.available ? L("Aktywny", "Active", "Aktiv") : L("Brak bazy", "No database", "Ingen databas");
    $("#ocm-summary-grid").innerHTML = [
      [L("Tabele CAFD", "CAFD tables", "CAFD-tabeller"), sum.cafd_files_count ?? sum.cafd_tables ?? ((sum.bmw_untrimmed_cafds == null && sum.transferred_cafds == null) ? "–" : (sum.bmw_untrimmed_cafds || 0) + (sum.transferred_cafds || 0))],
      [L("Kody SA (VO)", "SA codes (VO)", "SA-koder (VO)"), sum.sa_codes_count ?? sum.sa_titles_count ?? "–"],
      ["TypeKeys", sum.typekeys_count ?? "–"],
      [L("Własne wpisy RE", "Own RE entries", "Egna RE-poster"), ocm?.custom_names?.total_custom_entries ?? custom.length],
    ].map(([k, v]) => `<div class="sum-item"><span>${esc(k)}</span><strong class="mono">${esc(v)}</strong></div>`).join("");

    if (!custom.length) {
      $("#ocm-custom-table").innerHTML = `<div class="empty-box"><p>${L("Plik my_names.tsv nie zawiera jeszcze własnych definicji. Wpisy zapisane przez AI (esys_cafd_inspect_search mode=\"save_name\") pojawią się tutaj automatycznie.", "my_names.tsv has no custom definitions yet. Entries saved by the AI (esys_cafd_inspect_search mode=\"save_name\") appear here automatically.", "my_names.tsv har inga egna definitioner än. Poster som AI sparar (esys_cafd_inspect_search mode=\"save_name\") visas här automatiskt.")}</p></div>`;
    } else {
      $("#ocm-custom-table").innerHTML = `
        <table class="grid-table">
          <thead><tr><th>CAFD</th><th>DID / Mask</th><th>${L("Nazwa funkcji", "Function name", "Funktionsnamn")}</th><th>Status</th><th>${L("Komentarz", "Comment", "Kommentar")}</th></tr></thead>
          <tbody>
            ${custom.map((r) => `
              <tr>
                <td class="mono">${esc(r.cafd_id || r.caf_id || "")}</td>
                <td class="mono">${esc(r.did_hex || r.did || "")} / ${esc(r.mask || "")}</td>
                <td class="mono" style="font-weight:600;">${esc(r.name || "")}</td>
                <td><span class="tag ${r.verified ? "tag-ok" : "tag-warn"}">${r.verified ? L("Zweryfikowana", "Verified", "Verifierad") : L("Hipoteza RE", "RE hypothesis", "RE-hypotes")}</span></td>
                <td>${esc(r.comment || "")}</td>
              </tr>
            `).join("")}
          </tbody>
        </table>
      `;
    }
  }

  function renderFilesList(backups, exportsList) {
    const el = $("#esys-files-list");
    const items = [];
    backups.forEach((b) => {
      const badgeCls = b.manifest_corrupt ? "tag-danger" : (b.ok === false ? "tag-warn" : "tag-ok");
      const badgeTxt = b.manifest_corrupt ? L("Uszkodzony manifest", "Corrupt manifest", "Skadat manifest") : (b.ok === false ? L("Niepełny backup", "Incomplete backup", "Ofullständig backup") : "Backup");
      items.push(`
        <button class="list-row" type="button" data-fscope="backups" data-frel="${esc(b.svt_rel || b.manifest_rel || `${b.name}/golden_manifest.json`)}">
          <span class="list-row-title"><span class="tag ${badgeCls}">${badgeTxt}</span> ${esc(b.name)}</span>
          <span class="list-row-sub mono">VIN ${esc(b.vin || "–")} (${b.file_count ?? "–"} ${L("plików", "files", "filer")})</span>
        </button>
      `);
    });
    exportsList.forEach((ex) => {
      items.push(`
        <button class="list-row" type="button" data-fscope="exports" data-frel="${esc(ex.rel)}">
          <span class="list-row-title"><span class="tag tag-accent">${esc(ex.kind)}</span> ${esc(ex.name)}</span>
          <span class="list-row-sub mono">${fmtBytes(ex.size_bytes)} (${fmtTime(ex.mtime)})</span>
        </button>
      `);
    });
    $("#esys-files-count").textContent = String(items.length);
    el.innerHTML = items.length ? items.join("") : `<div class="empty-box"><p>${L("Brak kopii zapasowych i eksportów w katalogu data/.", "No backups or exports in the data/ folder.", "Inga säkerhetskopior eller exporter i mappen data/.")}</p></div>`;
    el.querySelectorAll("[data-frel]").forEach((row) => {
      row.addEventListener("click", () => openEsysFile(row.dataset.fscope, row.dataset.frel));
    });
  }

  async function openEsysFile(scope, rel) {
    const myGen = (state.esysFileGen = (state.esysFileGen || 0) + 1);
    $("#esys-file-title").textContent = `${scope}/${rel}`;
    if (scope === "exports" && String(rel || "").toLowerCase().endsWith(".svg")) {
      const mediaUrl = "/api/media/" + String(rel).split("/").map(encodeURIComponent).join("/");
      $("#esys-file-viewer").innerHTML = `
        <div class="media-item" data-media-url="${esc(mediaUrl)}" data-media-cap="${esc(rel)}">
          <img src="${esc(mediaUrl)}" alt="${esc(rel)}" style="max-height:420px;" />
          <span class="media-label">${L("Kliknij, aby powiększyć grafikę SVG", "Click to enlarge the SVG graphic", "Klicka för att förstora SVG-grafiken")}</span>
        </div>
      `;
      wireMediaClicks($("#esys-file-viewer"));
      return;
    }
    $("#esys-file-viewer").innerHTML = `<div class="empty-box"><p>${L("Wczytywanie zawartości pliku...", "Loading file contents...", "Läser in filens innehåll...")}</p></div>`;
    const data = await fetchJson(`/api/esys/file?scope=${encodeURIComponent(scope)}&rel=${encodeURIComponent(rel)}`);
    if (myGen !== state.esysFileGen) return;
    if (!data.ok) {
      $("#esys-file-viewer").innerHTML = `<div class="empty-box"><p>${esc(data.error || L("Błąd odczytu pliku.", "File read error.", "Fel vid läsning av filen."))}</p></div>`;
      return;
    }
    const truncBanner = data.truncated
      ? `<div class="empty-box" style="margin-bottom:8px;padding:8px 12px;color:var(--warn);">${L("Podgląd został skrócony do 512 KB", "Preview truncated to 512 KB", "Förhandsvisningen är avkortad till 512 KB")} (${L("pełny rozmiar:", "full size:", "full storlek:")} ${fmtBytes(data.size_bytes)}).</div>`
      : "";
    if (data.svt && data.svt.ecus) {
      $("#esys-file-viewer").innerHTML = truncBanner + `
        <table class="grid-table">
          <thead><tr><th>${L("Adres", "Address", "Adress")}</th><th>${L("Sterownik", "ECU", "Styrdon")}</th><th>${L("Opis", "Description", "Beskrivning")}</th></tr></thead>
          <tbody>${data.svt.ecus.map((e) => `<tr><td class="mono">${esc(e.diag_hex || e.diag_addr_hex || "")}</td><td>${esc(e.base_variant || "")}</td><td>${esc(e.description || "")}</td></tr>`).join("")}</tbody>
        </table>
      `;
    } else if (data.json !== null && data.json !== undefined) {
      $("#esys-file-viewer").innerHTML = truncBanner + `<pre class="code-doc mono">${esc(JSON.stringify(data.json, null, 2))}</pre>`;
    } else {
      $("#esys-file-viewer").innerHTML = truncBanner + `<pre class="code-doc mono">${esc(data.text || "")}</pre>`;
    }
  }

  $("#btn-esys-refresh").addEventListener("click", loadEsysOverview);

  function renderDictionaries(dicts, filter) {
    const f = (filter || "").trim().toLowerCase();
    const fHex = f.startsWith("0x") ? f.slice(2) : f;
    const buildTable = (obj) => {
      const rows = Object.entries(obj || {}).filter(([k, v]) => !f || k.toLowerCase().includes(f) || (fHex && k.toLowerCase().includes(fHex)) || JSON.stringify(v).toLowerCase().includes(f));
      return `
        <table class="grid-table">
          <thead><tr><th>${L("Kod", "Code", "Kod")}</th><th>${L("Nazwa", "Name", "Namn")}</th><th>${L("ECU / Kategoria", "ECU / Category", "Styrdon / Kategori")}</th></tr></thead>
          <tbody>
            ${rows.slice(0, 120).map(([k, v]) => `
              <tr>
                <td class="mono" style="color:var(--accent-hi);font-weight:600;">0x${esc(k)}</td>
                <td>${esc(v.name || v)}</td>
                <td style="font-size:12px;color:var(--fg-secondary);">${esc([v.ecu, v.category].filter(Boolean).join(" / "))}</td>
              </tr>
            `).join("")}
          </tbody>
        </table>
      `;
    };
    $("#dict-fsc-table").innerHTML = buildTable(dicts.fsc);
    $("#dict-sfa-table").innerHTML = buildTable(dicts.sfa);
  }

  $("#dict-filter").addEventListener("input", (e) => {
    if (state.esysData?.dictionaries) renderDictionaries(state.esysData.dictionaries, e.target.value);
  });

  // ------------------------------------------------------------------------
  // SSE Stream & Boot
  // ------------------------------------------------------------------------
  // A state event: its server instance is recorded for any confirmation in flight before it is applied.
  function onSseState(parsed) {
    state.sseLost = false;
    noteSeenInstance(parsed.ui_instance, parsed.arbiter?.vehicle_context_generation);
    applyStateSnapshot(parsed, true);
  }

  function connectSse() {
    const el = $("#sse-status");
    const es = new EventSource("/api/events/stream");
    es.addEventListener("state", (ev) => {
      try {
        const parsed = JSON.parse(ev.data);
        el.classList.add("connected");
        el.innerHTML = `<span class="status-dot" aria-hidden="true"></span><span>${esc(L("Strumień SSE aktywny", "SSE stream active", "SSE-ström aktiv"))}</span>`;
        onSseState(parsed);
      } catch (_) {}
    });
    es.onerror = () => {
      state.sseLost = true;
      el.classList.remove("connected");
      el.innerHTML = `<span class="status-dot" aria-hidden="true"></span><span>${esc(L("Ponawianie strumienia", "Reconnecting stream", "Återansluter dataström"))}</span>`;
      if (state.latest) {
        applyStateSnapshot(state.latest);
      } else {
        const sp = $("#shield-pill");
        if (sp) {
          sp.classList.remove("state-ok", "state-danger");
          sp.classList.add("state-warn");
          $("#shield-text").textContent = L("Status magistrali nieznany (brak SSE)", "Bus status unknown (no SSE)", "Status för bussen okänd (ingen SSE)");
        }
      }
    };
  }

  // ------------------------------------------------------------------------
  // UI languages (PL / EN / SV)
  // ------------------------------------------------------------------------
  const UI_I18N = {
    pl: {
      readonly_tag: "Tylko odczyt",
      appearance_btn: "Wygląd",
      appearance_title: "Wygląd",
      appearance_close: "Zamknij",
      appearance_preset: "Motyw",
      appearance_default: "Workbench (domyślny)",
      appearance_note: "Kolory bezpieczeństwa są zablokowane i motyw ich nie zmienia. Ustawienie zapisuje się tylko w tej przeglądarce, nic nie jest wysyłane do pojazdu.",
      no_session: "Brak sesji",
      lbl_connection: "Połączenie",
      lbl_rpm: "Obroty",
      lbl_speed: "Prędkość",
      bus_free: "Magistrala wolna",
      mode_observer: "Obserwator",
      mode_live: "Odczyt live",
      nav_overview: "Przegląd",
      nav_ista: "ISTA+ Baza",
      nav_telemetry: "Telemetria",
      nav_esys: "E-Sys Offline",
      nav_safety: "Bezpieczeństwo",
      sse_connecting: "Łączenie strumienia",
      rail_caption: "Lokalny interfejs 127.0.0.1 bez możliwości zapisu do ECU. Wszystkie zmiany wykonuje MCP z weryfikacją SafetyGate.",
      h1_overview: "Stanowisko diagnostyczne AI",
      lead_overview: "Nasłuch strumienia MCP w trybie pasywnym. Wywołania narzędzi pojawiają się na żywo.",
      dme_unknown: "DME: status nieznany",
      follow_ai: "Śledź kontekst AI",
      h2_ecu_topology: "Topologia sterowników ECU",
      key_ok: "Odpowiada",
      key_dtc: "Błąd DTC",
      key_dme: "Chroniony DME",
      key_idle: "Brak odczytu",
      h2_spotlight: "Podgląd kontekstu AI",
      waiting: "Oczekiwanie",
      empty_spotlight: "Gdy AI sprawdzi błąd DTC, dokument naprawczy ISTA+, schemat elektryczny SVG, raport zdrowia lub różnice NCD, podgląd pojawi się tutaj automatycznie.",
      h2_mcp_stream: "Strumień MCP",
      h1_ista: "Baza serwisowa ISTA+ 4.62",
      lead_ista: "Przeszukiwanie lokalnej bazy SQLite offline: kody błędów, instrukcje krok po kroku ze zdjęciami, schematy SVG i momenty dokręcania.",
      ista_opt_fault: "Kod błędu DTC",
      ista_opt_docs: "Instrukcje i procedury",
      ista_opt_wiring: "Schematy elektryczne SVG",
      ista_opt_torques: "Momenty dokręcania i płyny",
      ista_opt_vin: "Dekoder VIN",
      ista_query_ph: "Wpisz kod hex (np. 8041B6), hasło (np. spark plug, BDC) lub 17-znakowy VIN...",
      ista_model_ph: "Model (np. F48)",
      btn_search: "Szukaj",
      h1_telemetry: "Telemetria i wykresy parametrów",
      lead_telemetry: "Odczyt wyłącznie bez zapisu (EDIABAS Read-Only). Gdy AI przejmie magistralę, próbkowanie zatrzymuje się automatycznie.",
      btn_reset_peaks: "Zeruj maksima",
      btn_export_csv: "Eksportuj CSV",
      btn_start_live: "Rozpocznij odczyt",
      btn_stop_live: "Zatrzymaj odczyt",
      btn_demo: "Symulacja biurkowa",
      h1_esys: "E-Sys Offline i baza kodowania",
      lead_esys: "Podgląd drzewa sterowników SVT, 23 plików Cheat Sheets XML, definicji OpenCAFDMap, kopii zapasowych oraz słowników FSC i SFA.",
      btn_refresh: "Odśwież dane",
      sub_svt: "Drzewo SVT",
      sub_ocm: "OpenCAFDMap i RE",
      sub_files: "Kopie i pliki Diff",
      sub_dicts: "Słownik FSC i SFA",
      h1_safety: "Bezpieczeństwo magistrali i dziennik audytu",
      lead_safety: "Stan blokady VehicleBusArbiter, aktywne progi ochronne SafetyGate oraz historia zapisów bezpieczeństwa.",
      state_free: "Wolna",
      h2_safety_limits: "Limity SafetyGate",
      state_active: "Aktywne",
      h2_audit_log: "Dziennik audytu bezpieczeństwa",
      pk_rpm: "Maks. obroty",
      pk_speed: "Maks. prędkość",
      pk_boost: "Maks. doładowanie",
      pk_oil: "Maks. olej",
      pk_volt: "Min. KL30",
      pk_0100: "Czas 0–100 km/h",
      ch_speed_rpm: "Prędkość i obroty silnika",
      leg_rpm: "Obroty (rpm)",
      leg_speed: "Prędkość (km/h)",
      ch_boost_temp: "Doładowanie i temperatury",
      leg_boost: "Doładowanie (bar)",
      leg_oil: "Olej (°C)",
      leg_coolant: "Ciecz (°C)",
      h2_last_sample: "Ostatnia próbka EDIABAS",
      h2_cs_catalog: "Katalog kodowań FDL (XML)",
      cs_query_ph: "Szukaj (np. start stop, carplay, mirror)...",
      cs_caf_ph: "CAFD (opcjonalnie)",
      btn_filter: "Filtruj",
      readonly_title: "Serwer UI nie zawiera żadnych endpointów zapisu do pojazdu",
      aria_vehicle: "Bieżący stan pojazdu",
      aria_mode: "Tryb komunikacji UI",
      aria_sections: "Sekcje stanowiska",
      aria_stream: "Strumień zdarzeń MCP",
      aria_examples: "Przykładowe wyszukiwania",
      aria_zoom_in: "Powiększ schemat",
      aria_zoom_out: "Pomniejsz schemat",
      aria_instruments: "Wskaźniki bieżące",
      aria_peaks: "Wartości szczytowe sesji",
      aria_chart_speed: "Wykres prędkości i obrotów w czasie",
      aria_chart_boost: "Wykres doładowania i temperatur w czasie",
      aria_esys_tabs: "Moduły E-Sys Offline",
      bus_unknown: "Status magistrali nieznany",
      yield_text: "Odczyt live wstrzymany. AI przejęło magistralę pojazdu.",
      calls_zero: "0 wywołań",
      ai_ready: "Gotowy. Oczekiwanie na polecenie MCP.",
      no_tool: "brak narzędzia",
      ai_standby: "Czuwanie",
      events_zero: "0 zdarzeń",
      empty_timeline: "Brak zarejestrowanych wywołań w tej sesji. Uruchom narzędzie MCP w czacie, aby zobaczyć jego przebieg i czas wykonania.",
      examples_lbl: "Przykłady:",
      chip_spark: "Świece zapłonowe",
      chip_brake: "Momenty hamulców",
      chip_bdc: "Schemat BDC",
      h2_results: "Wyniki",
      empty_ista_list: "Wpisz zapytanie powyżej lub wybierz przykład. Kliknięcie wyniku otworzy pełną instrukcję ze zdjęciami lub interaktywny schemat SVG.",
      h2_doc_preview: "Podgląd dokumentu",
      empty_ista_viewer: "Wybierz dokument z listy po lewej. Ilustracje naprawcze otwierają się w powiększeniu, a schematy SSP obsługują zoom rolką i przeciąganie.",
      lbl_gauge_preset: "Zestaw parametrów EDIABAS",
      lbl_gauge_interval: "Interwał próbkowania",
      samples_zero: "0 próbek",
      empty_telemetry: "Uruchom odczyt z podłączonego samochodu albo włącz Symulację biurkową, aby przetestować wskaźniki i wykresy bez pojazdu.",
      h2_svt_modules: "Moduły w pliku SVT",
      no_svt: "Brak pliku SVT",
      loading_svt: "Ładowanie drzewa SVT...",
      h2_ocm_custom: "Własne definicje reverse-engineering (my_names.tsv)",
      checking: "Sprawdzanie",
      h2_backups: "Kopie zapasowe i eksporty",
      h2_file_preview: "Podgląd pliku",
      empty_files: "Wybierz kopię zapasową lub eksport z listy, aby wyświetlić zawartość w trybie tylko do odczytu.",
      entries_zero: "0 wpisów",
      media_cap: "Podgląd grafiki ISTA+",
      btn_close: "Zamknij",
    },
    en: {
      readonly_tag: "Read-Only",
      appearance_btn: "Appearance",
      appearance_title: "Appearance",
      appearance_close: "Close",
      appearance_preset: "Theme",
      appearance_default: "Workbench (default)",
      appearance_note: "Safety colours are locked and a theme cannot change them. The setting is stored in this browser only; nothing is sent to the vehicle.",
      no_session: "No session",
      lbl_connection: "Connection",
      lbl_rpm: "RPM",
      lbl_speed: "Speed",
      bus_free: "Bus free",
      mode_observer: "Observer",
      mode_live: "Live Read",
      nav_overview: "Overview",
      nav_ista: "ISTA+ KB",
      nav_telemetry: "Telemetry",
      nav_esys: "E-Sys Offline",
      nav_safety: "Safety",
      sse_connecting: "Connecting stream",
      rail_caption: "Local 127.0.0.1 read-only cockpit with zero ECU write endpoints. All writes go through MCP with SafetyGate.",
      h1_overview: "AI Diagnostic Workbench",
      lead_overview: "Passive MCP event stream monitor. Tool calls appear live as the assistant works.",
      dme_unknown: "DME: status unknown",
      follow_ai: "Auto-follow AI context",
      h2_ecu_topology: "ECU Topology Matrix",
      key_ok: "Responding",
      key_dtc: "DTC Fault",
      key_dme: "Protected DME",
      key_idle: "Not read",
      h2_spotlight: "AI Context Spotlight",
      waiting: "Waiting",
      empty_spotlight: "When AI inspects a DTC fault, ISTA+ repair manual, SVG wiring diagram, health report, or NCD diff, the preview appears here automatically.",
      h2_mcp_stream: "MCP Stream",
      h1_ista: "ISTA+ 4.62 Service Knowledge Base",
      lead_ista: "Offline local SQLite search: DTC fault codes, step-by-step repair manuals with images, SVG wiring diagrams, and tightening torques.",
      ista_opt_fault: "DTC Fault Code",
      ista_opt_docs: "Manuals & Procedures",
      ista_opt_wiring: "SVG Wiring Diagrams",
      ista_opt_torques: "Torques & Fluids",
      ista_opt_vin: "VIN Decoder",
      ista_query_ph: "Enter hex code (e.g. 8041B6), keyword (e.g. spark plug, BDC), or 17-char VIN...",
      ista_model_ph: "Model (e.g. F48)",
      btn_search: "Search",
      h1_telemetry: "Live Telemetry & Parameter Charts",
      lead_telemetry: "Strictly read-only (EDIABAS Read-Only). Sampling pauses automatically whenever AI acquires the vehicle bus.",
      btn_reset_peaks: "Reset Peaks",
      btn_export_csv: "Export CSV",
      btn_start_live: "Start Polling",
      btn_stop_live: "Stop Polling",
      btn_demo: "Desk Simulation",
      h1_esys: "E-Sys Offline & Coding Database",
      lead_esys: "Browse SVT ECU tree, 23 XML Cheat Sheets, OpenCAFDMap definitions, Golden Backups, and FSC / SFA dictionaries.",
      btn_refresh: "Refresh",
      sub_svt: "SVT Tree",
      sub_ocm: "OpenCAFDMap & RE",
      sub_files: "Backups & Diffs",
      sub_dicts: "FSC & SFA Dictionary",
      h1_safety: "Bus Safety & Security Audit Log",
      lead_safety: "VehicleBusArbiter lock state, active SafetyGate thresholds, and security audit history.",
      state_free: "Free",
      h2_safety_limits: "SafetyGate Limits",
      state_active: "Active",
      h2_audit_log: "Security Audit Log",
      pk_rpm: "Peak RPM",
      pk_speed: "Peak Speed",
      pk_boost: "Peak Boost",
      pk_oil: "Peak Oil",
      pk_volt: "Min KL30",
      pk_0100: "0–100 km/h",
      ch_speed_rpm: "Vehicle Speed & Engine RPM",
      leg_rpm: "RPM",
      leg_speed: "Speed (km/h)",
      ch_boost_temp: "Boost Pressure & Temperatures",
      leg_boost: "Boost (bar)",
      leg_oil: "Oil (°C)",
      leg_coolant: "Coolant (°C)",
      h2_last_sample: "Latest EDIABAS Sample",
      h2_cs_catalog: "FDL Coding Catalog (XML)",
      cs_query_ph: "Search (e.g. start stop, carplay, mirror)...",
      cs_caf_ph: "CAFD (optional)",
      btn_filter: "Filter",
      readonly_title: "The UI server has no endpoints that write to the vehicle",
      aria_vehicle: "Current vehicle state",
      aria_mode: "UI communication mode",
      aria_sections: "Workstation sections",
      aria_stream: "MCP event stream",
      aria_examples: "Example searches",
      aria_zoom_in: "Zoom in diagram",
      aria_zoom_out: "Zoom out diagram",
      aria_instruments: "Live gauges",
      aria_peaks: "Session peak values",
      aria_chart_speed: "Speed and RPM over time",
      aria_chart_boost: "Boost and temperatures over time",
      aria_esys_tabs: "E-Sys Offline modules",
      bus_unknown: "Bus status unknown",
      yield_text: "Live read paused. The AI has taken over the vehicle bus.",
      calls_zero: "0 calls",
      ai_ready: "Ready. Waiting for MCP command.",
      no_tool: "no tool",
      ai_standby: "Standby",
      events_zero: "0 events",
      empty_timeline: "No recorded tool calls in this session yet. Invoke an MCP tool in chat to watch its progress and latency.",
      examples_lbl: "Examples:",
      chip_spark: "Spark plugs",
      chip_brake: "Brake torques",
      chip_bdc: "BDC diagram",
      h2_results: "Results",
      empty_ista_list: "Type a query above or pick an example. Clicking a result opens the full instruction with photos or an interactive SVG diagram.",
      h2_doc_preview: "Document preview",
      empty_ista_viewer: "Pick a document from the list on the left. Repair illustrations open enlarged, and SSP diagrams support wheel zoom and dragging.",
      lbl_gauge_preset: "EDIABAS parameter set",
      lbl_gauge_interval: "Sampling interval",
      samples_zero: "0 samples",
      empty_telemetry: "Start a read from the connected car, or turn on the desk simulation to test the gauges and charts without a vehicle.",
      h2_svt_modules: "Modules in the SVT file",
      no_svt: "No SVT file",
      loading_svt: "Loading SVT tree...",
      h2_ocm_custom: "Own reverse-engineering definitions (my_names.tsv)",
      checking: "Checking",
      h2_backups: "Backups and exports",
      h2_file_preview: "File preview",
      empty_files: "Pick a backup or export from the list to view its contents read-only.",
      entries_zero: "0 entries",
      media_cap: "ISTA+ image preview",
      btn_close: "Close",
    },
    sv: {
      readonly_tag: "Endast läsning",
      appearance_btn: "Utseende",
      appearance_title: "Utseende",
      appearance_close: "Stäng",
      appearance_preset: "Tema",
      appearance_default: "Workbench (standard)",
      appearance_note: "Säkerhetsfärgerna är låsta och ändras inte av ett tema. Inställningen sparas bara i den här webbläsaren, inget skickas till bilen.",
      no_session: "Ingen session",
      lbl_connection: "Anslutning",
      lbl_rpm: "Varvtal",
      lbl_speed: "Hastighet",
      bus_free: "Bussen ledig",
      mode_observer: "Observatör",
      mode_live: "Live-läsning",
      nav_overview: "Översikt",
      nav_ista: "ISTA+ databas",
      nav_telemetry: "Telemetri",
      nav_esys: "E-Sys offline",
      nav_safety: "Säkerhet",
      sse_connecting: "Ansluter dataström",
      rail_caption: "Lokalt gränssnitt på 127.0.0.1 utan skrivning till styrdon. Alla skrivningar går via MCP med kontroll i SafetyGate.",
      h1_overview: "AI-diagnosstation",
      lead_overview: "Passiv avlyssning av MCP-händelseströmmen. Verktygsanrop visas live medan assistenten arbetar.",
      dme_unknown: "DME: status okänd",
      follow_ai: "Följ AI-kontext",
      h2_ecu_topology: "Styrdonstopologi (ECU)",
      key_ok: "Svarar",
      key_dtc: "Felkod (DTC)",
      key_dme: "Skyddad DME",
      key_idle: "Ej avläst",
      h2_spotlight: "AI-kontext i fokus",
      waiting: "Väntar",
      empty_spotlight: "När AI:n granskar en felkod (DTC), en reparationsanvisning i ISTA+, ett SVG-kopplingsschema, en hälsorapport eller NCD-skillnader visas förhandsvisningen här automatiskt.",
      h2_mcp_stream: "MCP-ström",
      h1_ista: "ISTA+ 4.62 servicedatabas",
      lead_ista: "Offlinesökning i lokal SQLite-databas: felkoder (DTC), reparationsanvisningar steg för steg med bilder, SVG-kopplingsscheman och åtdragningsmoment.",
      ista_opt_fault: "Felkod (DTC)",
      ista_opt_docs: "Anvisningar och procedurer",
      ista_opt_wiring: "SVG-kopplingsscheman",
      ista_opt_torques: "Åtdragningsmoment och vätskor",
      ista_opt_vin: "VIN-avkodare",
      ista_query_ph: "Ange hexkod (t.ex. 8041B6), sökord (t.ex. spark plug, BDC) eller VIN med 17 tecken...",
      ista_model_ph: "Modell (t.ex. F48)",
      btn_search: "Sök",
      h1_telemetry: "Telemetri och parameterdiagram",
      lead_telemetry: "Endast läsning (EDIABAS Read-Only). Avläsningen pausas automatiskt när AI:n tar över fordonsbussen.",
      btn_reset_peaks: "Nollställ statistik",
      btn_export_csv: "Exportera CSV",
      btn_start_live: "Starta avläsning",
      btn_stop_live: "Stoppa avläsning",
      btn_demo: "Skrivbordssimulering",
      h1_esys: "E-Sys offline och kodningsdatabas",
      lead_esys: "Bläddra i SVT-trädet med styrdon, 23 Cheat Sheets i XML, OpenCAFDMap-definitioner, Golden Backups och FSC-/SFA-ordlistor.",
      btn_refresh: "Uppdatera",
      sub_svt: "SVT-träd",
      sub_ocm: "OpenCAFDMap och RE",
      sub_files: "Säkerhetskopior och diffar",
      sub_dicts: "FSC- och SFA-ordlista",
      h1_safety: "Fordonsbussens säkerhet och granskningslogg",
      lead_safety: "Låsstatus för VehicleBusArbiter, aktiva gränsvärden i SafetyGate och historik över säkerhetshändelser.",
      state_free: "Ledig",
      h2_safety_limits: "Gränsvärden i SafetyGate",
      state_active: "Aktiva",
      h2_audit_log: "Granskningslogg",
      pk_rpm: "Max varvtal",
      pk_speed: "Max hastighet",
      pk_boost: "Max laddtryck",
      pk_oil: "Max oljetemp.",
      pk_volt: "Min KL30",
      pk_0100: "0–100 km/h",
      ch_speed_rpm: "Hastighet och motorvarvtal",
      leg_rpm: "Varvtal (rpm)",
      leg_speed: "Hastighet (km/h)",
      ch_boost_temp: "Laddtryck och temperaturer",
      leg_boost: "Laddtryck (bar)",
      leg_oil: "Olja (°C)",
      leg_coolant: "Kylvätska (°C)",
      h2_last_sample: "Senaste EDIABAS-avläsning",
      h2_cs_catalog: "FDL-kodningskatalog (XML)",
      cs_query_ph: "Sök (t.ex. start stop, carplay, mirror)...",
      cs_caf_ph: "CAFD (valfritt)",
      btn_filter: "Filtrera",
      readonly_title: "UI-servern har inga endpoints som skriver till bilen",
      aria_vehicle: "Bilens aktuella läge",
      aria_mode: "UI-kommunikationsläge",
      aria_sections: "Arbetsstationens delar",
      aria_stream: "MCP-händelseström",
      aria_examples: "Exempelsökningar",
      aria_zoom_in: "Zooma in schemat",
      aria_zoom_out: "Zooma ut schemat",
      aria_instruments: "Aktuella mätare",
      aria_peaks: "Sessionens toppvärden",
      aria_chart_speed: "Hastighet och varvtal över tid",
      aria_chart_boost: "Laddtryck och temperaturer över tid",
      aria_esys_tabs: "E-Sys Offline-moduler",
      bus_unknown: "Bussens status okänd",
      yield_text: "Live-läsning pausad. AI har tagit över bilens buss.",
      calls_zero: "0 anrop",
      ai_ready: "Redo. Väntar på MCP-kommando.",
      no_tool: "inget verktyg",
      ai_standby: "Viloläge",
      events_zero: "0 händelser",
      empty_timeline: "Inga registrerade verktygsanrop i den här sessionen ännu. Anropa ett MCP-verktyg i chatten för att följa förlopp och svarstid.",
      examples_lbl: "Exempel:",
      chip_spark: "Tändstift",
      chip_brake: "Bromsmoment",
      chip_bdc: "BDC-schema",
      h2_results: "Resultat",
      empty_ista_list: "Skriv en sökning ovan eller välj ett exempel. Ett klick på en träff öppnar hela anvisningen med bilder eller ett interaktivt SVG-schema.",
      h2_doc_preview: "Förhandsvisning av dokument",
      empty_ista_viewer: "Välj ett dokument i listan till vänster. Reparationsbilder öppnas förstorade, och SSP-scheman kan zoomas med hjulet och dras.",
      lbl_gauge_preset: "EDIABAS-parameteruppsättning",
      lbl_gauge_interval: "Avläsningsintervall",
      samples_zero: "0 avläsningar",
      empty_telemetry: "Starta en avläsning från den anslutna bilen, eller slå på skrivbordssimuleringen för att testa mätare och diagram utan bil.",
      h2_svt_modules: "Styrdon i SVT-filen",
      no_svt: "Ingen SVT-fil",
      loading_svt: "Läser in SVT-trädet...",
      h2_ocm_custom: "Egna reverse engineering-definitioner (my_names.tsv)",
      checking: "Kontrollerar",
      h2_backups: "Säkerhetskopior och exporter",
      h2_file_preview: "Förhandsvisning av fil",
      empty_files: "Välj en säkerhetskopia eller export i listan för att visa innehållet skrivskyddat.",
      entries_zero: "0 poster",
      media_cap: "Förhandsvisning av ISTA+-bild",
      btn_close: "Stäng",
    },
  };

  function applyUiLang(lang) {
    const eff = ["en", "sv"].includes(lang) ? lang : "pl";
    state.lang = eff;
    try { localStorage.setItem("bmw_bridge_lang", eff); } catch (_) {}
    document.documentElement.lang = eff;
    const dict = UI_I18N[eff];
    $$("[data-i18n]").forEach((el) => {
      const key = el.getAttribute("data-i18n");
      if (key && dict[key] !== undefined) el.textContent = dict[key];
    });
    // Elements whose text JS later replaces with live data: translate only while they still show a default.
    $$("[data-i18n-init]").forEach((el) => {
      const key = el.getAttribute("data-i18n-init");
      const defaults = Object.values(UI_I18N).map((d) => d[key]);
      if (key && dict[key] !== undefined && defaults.includes(el.textContent.trim())) el.textContent = dict[key];
    });
    $$("[data-i18n-aria]").forEach((el) => {
      const key = el.getAttribute("data-i18n-aria");
      if (key && dict[key] !== undefined) el.setAttribute("aria-label", dict[key]);
    });
    $$("[data-i18n-title]").forEach((el) => {
      const key = el.getAttribute("data-i18n-title");
      if (key && dict[key] !== undefined) el.setAttribute("title", dict[key]);
    });
    $$("[data-i18n-placeholder]").forEach((el) => {
      const key = el.getAttribute("data-i18n-placeholder");
      if (key && dict[key] !== undefined) el.setAttribute("placeholder", dict[key]);
    });
    Object.keys(UI_I18N).forEach((code) => {
      const b = $(`#btn-lang-${code}`);
      if (!b) return;
      b.classList.toggle("active", eff === code);
      b.setAttribute("aria-pressed", String(eff === code));
    });
    initInstruments();
    renderPeaks();
    if (state.pollingYielded && !$("#yield-banner").classList.contains("hidden")) showPollingPause(state.pauseReason);
    const sseEl = $("#sse-status");
    if (sseEl && sseEl.classList.contains("connected")) {
      sseEl.innerHTML = `<span class="status-dot" aria-hidden="true"></span><span>${esc(L("Strumień SSE aktywny", "SSE stream active", "SSE-ström aktiv"))}</span>`;
    } else if (sseEl && state.sseLost) {
      sseEl.innerHTML = `<span class="status-dot" aria-hidden="true"></span><span>${esc(L("Ponawianie strumienia", "Reconnecting stream", "Återansluter dataström"))}</span>`;
    }
    if (state.latest) applyStateSnapshot(state.latest);
    if (state.istaTitle?.labels) setIstaTitle(state.istaTitle.labels, state.istaTitle.suffix);
    $$("[data-l3-pl]").forEach((el) => { el.textContent = el.dataset[`l3${eff === "sv" ? "Sv" : eff === "en" ? "En" : "Pl"}`]; });
    // Relabel preset groups in place; the selected preset is kept.
    $$("#gauge-preset optgroup[data-group]").forEach((og) => { og.label = presetGroupLabel(og.dataset.group); });
    const presetMaps = { gauge: state.presetData?.gauge_presets, bridge: state.presetData?.bridge_presets };
    $$("#gauge-preset option[data-group]").forEach((opt) => {
      const v = presetMaps[opt.dataset.group]?.[opt.value];
      if (v) opt.textContent = presetOptionLabel(opt.value, v);
    });
    drawAllCharts();
    if (state.esysData) {
      const d = state.esysData;
      renderSvtTree(d.latest_svt);
      if (state.csLast || d.cheatsheets) renderCheatSheets(state.csLast || d.cheatsheets);
      renderOcm(d.opencafdmap);
      renderFilesList(d.backups || [], d.exports || []);
      renderDictionaries(d.dictionaries || {}, $("#dict-filter")?.value || "");
    }
  }

  Object.keys(UI_I18N).forEach((code) => $(`#btn-lang-${code}`)?.addEventListener("click", () => applyUiLang(code)));

  // ------------------------------------------------------------------------
  // Appearance panel: visual theme only. Stored in localStorage, never sent
  // to the server or the vehicle. Mode follows the preset (docs/design/README.md).
  // ------------------------------------------------------------------------
  const UI_THEMES = {
    vvb: "dark", neutral: "dark", daylight: "light", graphite: "dark",
    pitwall: "dark", contrast: "dark", nordic: "dark", night: "dark",
  };
  function applyUiTheme(theme, redraw = true) {
    const eff = Object.prototype.hasOwnProperty.call(UI_THEMES, theme) ? theme : "default";
    const root = document.documentElement;
    if (eff === "default") {
      root.removeAttribute("data-theme");
      root.removeAttribute("data-mode");
    } else {
      root.setAttribute("data-theme", eff);
      root.setAttribute("data-mode", UI_THEMES[eff]);
    }
    try { localStorage.setItem("bmw_bridge_theme", eff); } catch (_) {}
    $$('input[name="ui-theme"]').forEach((r) => { r.checked = r.value === eff; });
    if (redraw) drawAllCharts();
  }
  const appearanceDialog = $("#appearance-dialog");
  $("#btn-appearance")?.addEventListener("click", () => appearanceDialog?.showModal());
  $("#appearance-close")?.addEventListener("click", () => appearanceDialog?.close());
  appearanceDialog?.addEventListener("click", (e) => { if (e.target === appearanceDialog) appearanceDialog.close(); });
  $$('input[name="ui-theme"]').forEach((r) => r.addEventListener("change", () => applyUiTheme(r.value)));

  async function boot() {
    let savedTheme = "default";
    try { savedTheme = localStorage.getItem("bmw_bridge_theme") || "default"; } catch (_) {}
    applyUiTheme(savedTheme, false); // charts are drawn after the first /api/state snapshot
    let savedLang = "pl";
    try { savedLang = localStorage.getItem("bmw_bridge_lang") || "pl"; } catch (_) {}
    applyUiLang(savedLang);
    // Load presets asynchronously without blocking initial /api/state or SSE connection (#343)
    loadTelemetryPresets().catch(() => {});
    // A live sample that arrives first may already have adopted a server instance (for example one that
    // restarted meanwhile). The delayed bootstrap snapshot then does not switch back from it:
    // the stream brings the current snapshot.
    const ctxAtDispatch = liveCtxKey();
    const initial = await fetchJson("/api/state");
    if (initial && initial.ok) {
      // A superseded snapshot is skipped; the shield and the DME lock stay unknown until the stream
      // delivers one.
      if (!bootstrapSuperseded(ctxAtDispatch, initial)) applyStateSnapshot(initial);
    } else {
      const sp = $("#shield-pill");
      if (sp) {
        sp.classList.remove("state-ok", "state-danger");
        sp.classList.add("state-warn");
        $("#shield-text").textContent = L("Status magistrali nieznany", "Bus status unknown", "Bussens status okänd");
      }
    }
    drawAllCharts();
    setTimeout(connectSse, 1200);
  }

  boot();
})();
