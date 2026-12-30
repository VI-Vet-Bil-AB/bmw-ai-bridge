# ROADMAP.md

Planned and open work for Vi Vet Bil AB's `bmw-ai-bridge`. Items that come from the original project's roadmap are marked "(upstream)": R-10 to R-13.

Last reviewed: 2026-12-18.

## How this file works

- Each item has a stable ID (`R-<n>`). IDs are never reused or renumbered, so issues, PRs and commits can refer to them.
- An item is in exactly one section: **Now** (being worked on), **Next** (ready to start), **Waiting** (needs a decision or someone outside the repo), **Later** (agreed, not scheduled) or **Done**.
- Every item names its area, its risk (per the labels in `.coderabbit.yaml`) and what "done" means. Items in **Later** may leave out "done" until they move to **Next**.
- **Done** rows for work merged before this file existed have no ID (`–`). Everything added after gets an ID.
- The pull request that starts, completes or changes an item updates this file in the same PR. Move finished items to **Done** with the PR number.
- Only the owner (@kristianlyckebris) adds items to **Now** or **Next**, or changes a decision. Agents may propose items in a PR or an issue.
- An item that touches an ECU write path or the safety layer is `risk:critical` and follows every rule in `AGENTS.md`, including a matching invariant test.
- Keep each item to a few lines. Design detail goes in `docs/design/` or the linked issue, not here.

## Now

### R-1 Server texts in PL/EN/SV
- Area: `ui`, `mcp` · Risk: `risk:high`
- The server sends narration, shield reasons and event details in Polish only (`*_pl` fields).
- PR #25 (merged) adds `title_i18n`, `detail_i18n`, `narration_i18n` and `reason_i18n` (`{pl, en, sv}`) next to the existing `*_pl` fields.
- Done when: every user-visible server text has all three languages and the cockpit picks the active one. Known remainder after #25: `auto_follow.title` in `ui_events.py` is still Polish.

## Next

### R-3 ISTA result lists relabel on language switch
- Area: `ui` · Risk: `risk:medium`
- Some generated ISTA result lists keep the language they were rendered in.
- Done when: switching language relabels open results without reloading them.

### R-4 Remaining Appearance axes and fonts
- Area: `ui` · Risk: `risk:medium`
- The 8 palette presets and the Appearance panel are live. Not wired yet: `data-layout`, `data-density`, `data-strip-size`, and the non-Plex fonts.
- Done when: the axes in `docs/design/README.md` work in the cockpit, and every font a preset uses is self-hosted OFL woff2 in `ui_static/fonts/`.

### R-5 Make the Windows test job required
- Area: `tests`, `ci` · Risk: `risk:low`
- `tests/test_bridge.py` now skips the tests that need ISTA/E-Sys or compiled workers on hosted runners, and `test (windows-latest)` is no longer `continue-on-error`.
- Done when: `test (windows-latest)` is a required check in the `main` ruleset (owner decision).

## Waiting

### R-6 Workshop fields in the backend: plate, work order, DTC confidence, session timeline
- Area: `ui`, `mcp` · Risk: `risk:high`
- Shown as placeholders in the VVB design (`docs/design/README.md`, "Workshop fields"). The backend provides none of them today.
- Waiting on: owner decision on the source (operator entry, DMS integration, AI assessment) and on adding a session id for a per-session timeline. No endpoint is added before that decision.

### R-7 Upstream example VIN in tests
- Area: `tests`, `upstream` · Risk: `risk:medium`
- `tests/test_bridge.py` and `tests/test_invariant_matrix.py` use an example VIN from the upstream repository.
- Decision 2026-12-13: keep the files in line with upstream for now and report it upstream. Waiting on: the upstream report and its outcome.
- Done when: the tests use a synthetic VIN, either through an upstream sync or a VVB change the owner approves.

### R-8 Theme flash on page load
- Area: `ui` · Risk: `risk:high`
- The saved theme is applied after the page renders, so the default colours flash briefly. Fixing it cleanly needs a small inline script or a new static file, which means changing `_ALLOWED_STATIC_FILES` or the CSP in `ui_server.py`.
- Waiting on: owner decision to change the static allowlist.

### R-9 Cockpit hi-fi redesign, view by view
- Area: `ui`, `docs` · Risk: `risk:medium`
- Process: critique, directions and the theme system are done (PR #22, #23). Next is one approved hi-fi view at a time, then implementation in `ui_static/`.
- Mockups so far: `docs/design/mockups/` (labelled as proposals).
- Waiting on: owner choice of base theme and layout direction.
- Done when: every view meets the design acceptance criteria (safety visible within 2 s, readable from 2 m, any tool view within 2 clicks, all current fields kept, no text cut off at 1280 px in PL/EN/SV).

## Later

### R-10 Live vehicle validation across ENET and D-CAN (upstream)
- Area: `esys`, `ista`, `safety` · Risk: `risk:critical` for any live write
- Diagnostics, Golden Backup, FDL coding and service functions on real vehicles, including a live write with an external charger connected.

### R-11 Additional E-Sys and ISTA+ versions (upstream)
- Area: `esys`, `ista` · Risk: `risk:medium`
- Verify the E-Sys and ISTA+ releases listed in the README.

### R-12 Split `server.py` and `EsysPsdzWorker.java` into modules (upstream)
- Area: `mcp`, `workers` · Risk: `risk:critical` (touches write paths)
- Only after R-10. Behaviour-preserving, with the invariant matrix green before and after.

### R-13 More model-specific preset packs (upstream)
- Area: `data` · Risk: `risk:medium`
- Beyond the universal `.grp` and F48 presets.

### R-14 `dependency-review` workflow
- Area: `ci` · Risk: `risk:low`
- The job returns 403 on this repository. Fix the permissions or remove the job.

## Done

| ID | What | PR |
|---|---|---|
| – | Swedish UI and `README.sv.md` | #17 |
| – | Full invariant matrix in CI (`safety-invariants`) | #18 |
| – | Swedish README points support issues to the VVB repository | #19 |
| – | Cockpit design system: tokens, 8 themes, i18n additions (`docs/design/`) | #22 |
| – | Appearance panel and 8 themes in the cockpit | #23 |
| – | Remaining Polish UI strings translated; missing values shown as `–`; unknown bus and shield never shown as free; synthetic VIN in the ISTA chip | #24 |
| – | Agent instructions (`AGENTS.md`, `CLAUDE.md`, `REVIEW.md`) and this roadmap | #26 |
| R-2 | SafetyGate limits, DME/DDE lock and other safety settings show `–` (limits with "not configured") when the server does not send them, never a default value or "unlocked" | #28 |
| R-15 | Bus arbiter treats the klartext CLI, and klartext-mcp while connected to the car, as external bus holders | #27 |
| R-16 | README (EN/PL/SV), cockpit screenshots and design mockups brought up to date | #31 |
| R-17 | Cockpit marks KL30, RPM, speed, shield and bus arbiter as unknown (`–`, warning) while the event stream is disconnected, instead of keeping stale values or a green "Free" | #32 |
| R-18 | Quick gauge preset names and gauge status texts (HIGH/WARNING/LOW) in PL/EN/SV; a gauge with no reading shows `–` instead of "OK" | #35 |
| R-19 | Cockpit follows the MCP server's vehicle context across processes (one way, never into a write gate); an untrusted or ended context is shown as unknown | #42 |
