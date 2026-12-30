# Brand / Creative Integration Readiness Note

r11 made **no visual redesign**: no logo, colour, typography or framework change. New UI elements reuse existing classes (`card`, `btn`, `e2-tag`, `notice`, `reg-*`, `v095-*`) and existing colour values.

## Where the official design system will plug in

| Layer | Today | When brand assets arrive |
|---|---|---|
| Colour | CSS custom properties in the first `<style>` (`--pine`, `--green`, `--mint`, `--bg`, `--ink`, `--muted`, `--line`, `--amber`, `--red`, `--blue`) plus hard-coded hex values in later style blocks (`reg-*`, `v095-*`, `r09-*`, `mx-*`) | Replace values in one token sheet; convert the hard-coded hex values to the same tokens (≈ 40 occurrences) |
| Typography | `font: 14px/1.55 Inter, system-ui, … "Noto Sans JP"` on `body` | Swap the family and scale in one place; add Malay-safe fallback stack |
| Logo | Text mark "MERANTI" + letter tile | Replace the `.logo` / `.reg-logo` markup with the official SVG |
| Components | Buttons (`.btn`, `.reg-primary/.reg-secondary`, `.v095-btn`), cards, tags, notices, tables, steppers | Map each to the design-system component; three button families should become one |
| Status colours | `.ok/.warn/.bad` tags, `.mx-warn`, `.notice` | Use semantic tokens (success / warning / danger / info) |

## Business logic is separate from styling

All r11 rules live in functions (`mxCan`, `mxProvision`, `mxClassify`, `mxCheckFile`, `mxRowStates`, `v07Publish` …) that return data or decisions; templates only render them. A visual refresh therefore does not need to touch authorization, staging, publish or workflow code, and the E2E suite (which asserts on state, not on pixels) guards against regressions.

## Pending from Brand / Creative

Logo files, colour palette with accessible contrast pairs, typography (Latin, Japanese, Malay), icon set, component specifications, illustration/empty-state style, tone of voice for EN/JA/BM.
