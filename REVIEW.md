# REVIEW.md

How to review a pull request in this repository, for human reviewers and review bots (Claude Code, CodeRabbit, Codex, Kilo and others). Repository rules are in [`AGENTS.md`](AGENTS.md); this file says what to check and how to report it.

A bot review never counts as the required approval. Only the code owner approves, and only on the exact head commit.

## How to report

- Lead with blocking findings, then non-blocking ones. Mark each as **Blocking** or **Non-blocking**.
- One finding per comment, anchored to the line. Say what is wrong, the concrete failure it causes and the smallest fix.
- Report only what the diff introduces or makes worse. Mention a pre-existing problem once, as non-blocking, if it affects the change.
- No praise, no summaries of unchanged code, no style preferences that `ruff` does not enforce.
- Never quote VINs, plates, FA/SVT/NCD content, FSC codes, keys or vehicle logs, even when they are in the diff. Name the file and line instead.

## Blocking

### Vehicle safety

- A safety invariant in `AGENTS.md` is weakened, bypassed, mocked away in production code or given a permissive default.
- A new or changed ECU write path (coding, FDL, VO/FA, TAL/flash, FSC, mutating routines, DTC clearing) without a matching new or updated test in `tests/test_invariant_matrix.py`.
- Code or a tool description that sets a confirmation flag, confirms a plan, supplies a `plan_hash` or lifts the DME/DDE lock on behalf of a human.
- An error on a write path that is swallowed, logged and ignored, or turned into an empty success. Write paths fail closed.
- A test in `tests/test_invariant_matrix.py` deleted, skipped or weakened, or an assertion changed to make a safety test pass.

### Zero-Write cockpit

- Any UI endpoint or control that can write to a vehicle, confirm a plan or change bridge configuration.
- A missing or unknown safety value shown as `0`, as green, as "free" or as "pass", or a hard-coded safety limit shown as if it came from the live config.
- Server or vehicle data inserted into `innerHTML` without `esc()`.
- The UI server bound to anything other than loopback, or CORS opened up.

### Data and licence

- Anything resembling a real VIN, plate, customer data, vehicle export, log, FSC code, key, token or proprietary BMW file.
- Changes to `LICENSE`, author attribution or `data/opencafdmap/LICENSE`.
- `setup.ps1` downloads without checksum verification, or more privileges than needed.

## Non-blocking (fix in the same PR when cheap)

- A user-visible string missing in one of Polish, English or Swedish, or text that does not relabel on a language switch. Swedish uses "styrdon" for ECU and keeps "dry-run".
- Colours that bypass the tokens in `docs/design/themes/tokens.css`, a theme that changes `--state-*`, contrast below WCAG AA, controls not reachable by keyboard, or state shown by colour alone.
- A new file in `ui_static/` without the matching change to `_ALLOWED_STATIC_FILES` (it will 404), or a CDN or remote resource. Fonts under `ui_static/fonts/` have their own route and need no allowlist change.
- More than one topic in the PR, a title that is not Conventional Commits, or an incomplete PR template.
- A change that completes or alters a roadmap item without updating `ROADMAP.md`.
- New abstractions where an existing pattern in the same file would do.

## Out of scope for review

- Implementation review of bulk data under `data/opencafdmap/` and screenshots under `docs/screenshots/`. The blocking data and licence checks still apply to them: inspect new images for VINs, plates and customer data.
- Suggestions to upgrade .NET Framework 4.8.1 or Java 11 in the workers.
- Failures in the advisory `test` CI matrix that also fail on `main`.
