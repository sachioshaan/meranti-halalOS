# Design system — MERANTI Modern Light

Status: PROPOSED. Source of truth: `<style id="meranti-modern-light">` in `public/index.html`.

## Token layers
**Foundation** (raw values): `--brand-pine #0f3d32`, `--brand-green #176b53`, `--brand-green-hover #125a45`, `--brand-mint #e8f2eb`, neutrals `--neutral-0…900` (`#ffffff #fafbf9 #f4f7f5 #eef2ef #e3e9e4 #cfd8d2 #56675e #45554c #1f1f1f`), status families (success, warning, danger, info, neutral × fg/bg/line), spacing `--space-1…12` (4/8/12/16/20/24/32/40/48), radius `--radius-sm 6 / md 8 / lg 12 / xl 16 / pill`, motion `--motion-fast 150ms / base 200ms`.
**Semantic** (roles): `--color-background`, `--color-surface`, `--color-surface-subtle`, `--color-surface-hover`, `--color-text-primary/secondary/strong/link`, `--color-border/-strong`, `--color-action-primary/-hover/-text`, `--color-action-secondary-*`, `--color-focus-ring`, `--color-selected-*`, `--color-nav-*`, `--shadow-overlay`.
**Component**: `--sidebar-width 248px`, `--sidebar-collapsed-width 68px`, `--header-height 64px`, `--content-max 1440px`, `--content-pad 32px`, `--button-height 40px`, `--button-height-sm 32px`, `--input-height 40px`, `--table-row-height 48px`, `--card-pad 20px`.
**Legacy aliases**: `--pine --green --mint --bg --ink --muted --line --white --shadow` and M309 `--warn-* --bad-* --ok-*` resolve to the semantic tokens, so earlier layers inherit the theme without edits.

## Contrast (WCAG 2.2 AA, measured)
| Pair | Ratio |
|---|---|
| text-primary #1f1f1f on surface #fff | 16.5:1 |
| text-secondary #56675e on background #fafbf9 | 5.8:1 |
| action text #fff on action #176b53 | 6.4:1 |
| nav active text #0f3d32 on mint #e8f2eb | 10.6:1 |
| warning fg #7a5215 on #fff6e8 | 6.4:1 |
| danger fg #8c2f27 on #fdf0ee | 7.4:1 |
| info fg #2f557d on #edf3fa | 6.9:1 |
| nav text secondary #56675e on sidebar #f4f7f5 | 5.6:1 |
| disabled text #7b8a82 on #f4f7f5 | 3.4:1 (disabled controls are exempt under WCAG 1.4.3; also shown with not-allowed cursor and no hover) |
Automated: axe-core 0 violations on 12 screens × EN/JA/BM (test ML-09).

## Typography
Stack `Inter, system-ui, -apple-system, "Segoe UI", "Noto Sans JP", sans-serif` (system fonts; no web-font download, so no loading cost). H1 28/650, H2 18/600, card title 17/600, H3 15/600, body 14, table 13.5, header cells 12/600, labels 13/500, secondary 12–13. Nothing visible below 12 px (ML-08). Weights 400/500/600 (+650 titles, 700 brand).

## Shape, elevation, motion
Buttons/inputs 8 px, status 6 px, cards 12 px, modals 16 px. Cards use a 1 px border, no shadow; shadow only for overlays (modal, toast, mobile drawer). Transitions 150–200 ms; `prefers-reduced-motion` disables them.

## Icons
One outline set drawn for MERANTI (24 px grid, 1.75 stroke, round caps): home, shield-check (Halal Operations), arrows (Connect), database (Data Management), sparkle (AI Assistant), building (Organization & Settings), flask (Demo tools), menu, collapse.

## Brand
Wordmark "MERANTI" in pine. The square "M" mark is a **placeholder (BRAND ASSET REQUIRED)** — no official logo file exists in the repository or project files; none was invented.
