# Cockpit design system (proposal)

Design work for the Zero-Write cockpit (`src/bmw_ai_bridge/ui_static/`). Nothing here is wired into the running UI yet. It is the reference for a later implementation PR.

Visual mockups of all themes, the Appearance panel and the DTC analysis view: Claude canvas "Zero-Write cockpit", page **themes** (link in the PR description).

## Principles

1. **Zero-Write.** No control may look like it writes to a vehicle. Future write workflows are shown only as read-only previews, disabled and labelled "Preview - read-only".
2. **Safety first.** KL30 voltage against the SafetyGate limits (12.2 V coding, 13.2 V flash), RPM, speed, DME/DDE protection (0x12, 0x13), bus arbiter owner and AI-priority shield are the most legible things on every screen. A missing value is shown as "–", never as 0 or as pass. Live values show their age. State is never shown by colour alone (icon + text + colour).
3. **One red.** `#E01F38` with white text, at most one primary button per view. `#F25C6E` for red text on dark. Never as a fill for safety states.
4. **Theme over a neutral base.** Components use semantic roles only. Removing a theme leaves the neutral base, which must work on its own.
5. **Offline.** Fonts are self-hosted woff2 in `ui_static/fonts/`. No CDN.
6. **Synthetic data only** in docs, mocks and tests (`TESTVIN0000000001`, `DEMO01`, `169.254.x.x`).

## Theme architecture

A theme is a set of independent axes, set as attributes on `<html>`:

| Attribute | Values | Changes |
|---|---|---|
| `data-theme` | `neutral`, `vvb`, `daylight`, `graphite`, `pitwall`, `contrast`, `nordic`, `night` | surfaces, text, accent, fonts, border width |
| `data-mode` | `dark`, `light` | locked state colour set |
| `data-layout` | `strip`, `console`, `annunciator` | how the safety strip is arranged |
| `data-strip-size` | `standard`, `xl` | safety readout size |
| `data-density` | `compact`, `comfortable` | spacing and row height |

Tokens: [`themes/tokens.css`](themes/tokens.css). Presets: [`themes/themes.json`](themes/themes.json).

### Locked state colours

Themes cannot change `--state-*`. The dark set is the DESIGN.md set. The light set (Daylight) is darkened so text and icons keep WCAG AA on light surfaces. This is a deliberate exception to "identical in every theme": the meaning and the icons stay the same, only luminance changes.

### Presets

| Preset | Mode | Layout | Fonts | Intended use |
|---|---|---|---|---|
| Neutral base | dark | strip | IBM Plex | unbranded default, white-label start |
| VVB Workshop | dark | annunciator | IBM Plex | Vi Vet Bil, with workshop fields |
| Daylight | light | strip | Atkinson Hyperlegible, JetBrains Mono | bright workshop, sunlight on screen |
| Graphite console | dark | console | Geist | dense desk use, engineer view |
| Pit wall | dark | strip XL | Barlow, JetBrains Mono | wall screen read from 2 m |
| High contrast | dark | annunciator | Atkinson Hyperlegible | low vision, 2 px borders, 16 px base |
| Nordic steel | dark | console | Public Sans | calm cool palette |
| Night shift | dark | annunciator | IBM Plex | dim workshop, warm low-glare palette |

All non-Plex fonts are OFL and must be self-hosted before a preset ships.

## Appearance panel (control panel inside the program)

One settings view, reachable from the rail. Controls: preset, layout, light mode, density, fonts, logo, accent (validated against AA before it can be applied), language EN/PL/SV, and a toggle for workshop fields. State colours are shown as locked. The only primary button is "Apply theme". Settings are stored in the browser (`localStorage`); nothing touches the vehicle or the bridge config.

## Workshop fields (VVB variant)

Placeholders in the mockups. **The backend does not provide these today**, and they need a decision before implementation:

| Field | Mock value | Needed source |
|---|---|---|
| Plate | `DEMO01` | new optional field, set by the operator or a DMS integration |
| Work order | `JC0000xxxx` | same as above |
| Session timeline | Session, KL30, DTC, preflight_blocked, Golden Backup, health_report | can be derived from `recent_events` + `audit_tail`, no new endpoint |
| DTC analysis confidence | 62 / 21 / 11 / 6 % | new AI/MCP source; must be labelled as an AI assessment |

## Strings

Proposed new strings for EN, SV and PL: [`i18n-additions.json`](i18n-additions.json). Swedish uses "styrdon" for ECU and keeps "dry-run" untranslated.

## Known contrast issue

`--text-3` on `--surface-3` is 4.2:1 in the dark themes, which fails AA for small text. Use `--text-2` for text on `--surface-3`. The pair comes from DESIGN.md and is flagged rather than changed here.
