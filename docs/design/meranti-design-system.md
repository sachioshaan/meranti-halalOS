# MERANTI design system (demo) — M309

> Superseded for new work by `docs/design/modern-light/design-system.md` (Modern Light, semantic tokens). Kept for history.

Status: PROPOSED; values are the ones already in production (309541e), consolidated — no new brand colours, logo or slogan.
Source of truth in code: `<style id="meranti-m309-styles">` in `public/index.html`.

## Colour tokens
| Token | Value | Use |
|---|---|---|
| --pine | #0f3d32 | sidebar, primary buttons, headings accent |
| --green | #176b53 | links, eyebrow, focus |
| --mint | #e8f2eb | success/selected backgrounds |
| --bg | #fafbf9 | page background |
| --ink | #1f1f1f | body text |
| --muted | #56675e | secondary text |
| --line | #e3e9e4 | borders |
| --amber / --red / --blue | #ad752c / #b9544c / #456b97 | legacy status accents |
| --warn-fg / --warn-bg / --warn-line | #7a5215 / #fff8ee / #ecd3b0 | warnings (AA at 11 px) |
| --bad-fg / --bad-bg | #8c2f27 / #fdf1ef | errors, expired |
| --ok-fg / --ok-bg | pine / mint | valid, done |

## Shape and type
Radius tokens: --radius-sm 8px (buttons, inputs), --radius-md 10px (cards inside cards), --radius-lg 12px (cards), --radius-pill 999px (pills, chips).
Type: Inter, system-ui, "Noto Sans JP" stack; 14 px body, 1.55 line height; h1 28 px weight 760; eyebrow 11 px uppercase green, letter-spaced.

## Page anatomy (every workflow screen)
1. Breadcrumb (group / screen) in the top bar. 2. Eyebrow `MERANTI / <group>`. 3. H1 = screen name. 4. Subtitle = organization workspace.
5. Synthetic-data notice. 6. Collapsed Demo controls. 7. Content cards.

## Components
Card (`.card`), table (`.tablewrap .table`), pill (`.pill good|warn|bad|info`), validity chip (`.mx-valid ok|warn|bad`),
empty state (`.mx-empty` with one primary action), task item (`.mx-itembtn`), stage bar (`.mx-stagebar`), activation list (`.mx-actlist`).

## Brand
Name: MERANTI. Product line: "Halal OS + Connect". Logo: VALIDATION REQUIRED (placeholder letter mark). No slogan.
