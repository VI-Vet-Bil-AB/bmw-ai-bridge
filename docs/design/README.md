# Cockpit design system (proposal)

Design work for the Zero-Write cockpit (`src/bmw_ai_bridge/ui_static/`).

**Status:** the 8 palette presets and the Appearance panel are live in the cockpit (button in the top bar, stored in `localStorage` as `bmw_bridge_theme`). The original workbench look stays the runtime default until a preset is chosen; `themes.json` `default` (`neutral`) names the recommended base for a new white-label deployment, not the cockpit's current fallback. Not wired yet: layout, density and strip-size axes, and non-Plex fonts (they must be self-hosted first, so every preset uses IBM Plex for now).

The colour values come from the design brief's `DESIGN.md` (kept with the design package, not in this repo). Inside this repo, [`themes/tokens.css`](themes/tokens.css) is the authoritative copy of those values.

Mockups of the proposed redesign are in [Mockups](#mockups) below. Screenshots of the cockpit as it is built today are in [`docs/screenshots/`](../screenshots/) and the main README.

## Mockups

**Proposals, not built.** These are design mockups for the redesign (ROADMAP R-9), made with synthetic data only (`TESTVIN0000000001`, `DEMO01`, `169.254.x.x`). Plate, work order, the session timeline and DTC confidence are placeholders: the backend does not provide them today (see [Workshop fields](#workshop-fields-vvb-variant)). The running cockpit does not look like this yet.

| Mockup | Shows |
|---|---|
| [`vvb-workshop.png`](mockups/vvb-workshop.png) | VVB Workshop theme, Swedish, annunciator safety strip, workshop fields and session timeline |
| [`neutral-base.png`](mockups/neutral-base.png) | Unbranded neutral base, English |
| [`daylight.png`](mockups/daylight.png) | Daylight theme for bright workshops |
| [`pit-wall.png`](mockups/pit-wall.png) | Pit wall theme with the large safety strip, for a wall screen read from 2 m |
| [`appearance-panel.png`](mockups/appearance-panel.png) | Full Appearance panel with layout, density, fonts, accent and contrast checks |
| [`dtc-analysis.png`](mockups/dtc-analysis.png) | DTC analysis view with ranked causes labelled as an AI assessment |

![Mockup: VVB Workshop theme (proposal, not built)](mockups/vvb-workshop.png)

<details>
<summary><strong>More mockups</strong></summary>

![Mockup: neutral base (proposal, not built)](mockups/neutral-base.png)

![Mockup: Daylight (proposal, not built)](mockups/daylight.png)

![Mockup: Pit wall (proposal, not built)](mockups/pit-wall.png)

![Mockup: Appearance panel (proposal, not built)](mockups/appearance-panel.png)

![Mockup: DTC analysis (proposal, not built)](mockups/dtc-analysis.png)

</details>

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
| `data-mode` | `dark`, `light` | locked state colour set. **Always set from the preset's `mode`**, never on its own: light state colours on dark surfaces fail contrast (info about 2.6:1) |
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

One settings view, reachable from the rail. Controls: preset, layout, light/dark (switches to a preset of that mode, it does not recolour the current one), density, fonts, logo, accent (validated before it can be applied: accent text against every surface at 4.5:1, and the button label against the accent fill at 4.5:1; if white and black labels both fail, the accent is rejected), language EN/PL/SV, and a toggle for workshop fields. State colours are shown as locked. The only primary button is "Apply theme". Settings are stored in the browser (`localStorage`); nothing touches the vehicle or the bridge config.

## Workshop fields (VVB variant)

Placeholders in the mockups. **The backend does not provide these today**, and they need a decision before implementation:

| Field | Mock value | Needed source |
|---|---|---|
| Plate | `DEMO01` | new optional field, set by the operator or a DMS integration |
| Work order | `JC0000xxxx` | same as above |
| Activity timeline | Session, KL30, DTC, preflight_blocked, Golden Backup, health_report | `recent_events` (last 60) + `audit_tail` (last 40) are not filtered by session, so they can show recent activity only. A true per-session timeline needs a session id and history from the backend |
| DTC analysis confidence | 62 / 21 / 11 / 6 % | new AI/MCP source; must be labelled as an AI assessment |

## Strings

Proposed new strings for EN, SV and PL: [`i18n-additions.json`](i18n-additions.json). Swedish uses "styrdon" for ECU and keeps "dry-run" untranslated.

## Known contrast issues

Measured against WCAG AA (4.5:1 for small text). Pairs not listed pass.

| Pair | Themes | Ratio | Rule |
|---|---|---|---|
| `--text-3` on `--surface-3` | Neutral, VVB, Graphite, Night shift | 4.2 to 4.3 | use `--text-2` for text on `--surface-3` |
| `--accent-text` on `--surface-3` | VVB | 4.46 | use `--text-2` for small text on `--surface-3`; accent text only on `--surface-1`/`--surface-2` |
| `--state-blocked` on `--surface-3` | Neutral, VVB, Graphite, Nordic steel | 4.2 to 4.5 | put small blocked labels on `--state-blocked-surface` (chip), not directly on `--surface-3` |

Daylight, Pit wall and High contrast have no failing pairs. The `--text-3`/`--surface-3` pair comes from `DESIGN.md` and is flagged rather than changed here.
