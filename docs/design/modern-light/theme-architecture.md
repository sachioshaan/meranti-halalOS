# Theme architecture — future-ready, Modern Light only

Status: Modern Light IMPLEMENTED as default. Other themes PROPOSED for the future, NOT IMPLEMENTED.

## How it works now
- `<html data-theme="modern-light">` is set by `meranti-modern-light-shell` before first render.
- Every Modern Light rule is scoped to `[data-theme="modern-light"]` and reads semantic tokens; components never read foundation values directly (exceptions listed below).
- Legacy variable names from earlier layers are aliases of semantic tokens, so older CSS follows the theme.

## Adding a theme later (not done now)
1. Add `[data-theme="dark"]{ ...foundation + semantic overrides... }` — no component CSS changes.
2. Provide the selector UI and preference storage (user → organization policy → default). Store the preference separately from business data (as the sidebar preference already is: `meranti-ui-sidebar`).
3. Run ML-09 (axe) per theme; High Contrast must meet AAA text contrast where practical.

What a theme may change: colours, surfaces, borders, focus colour, shadows. What it may not: navigation IA, workflows, button meaning, form structure, permissions, state transitions, terminology. Density is a separate future preference (`--table-row-height`, `--button-height`, `--card-pad`).

## Not implemented (by instruction)
Theme picker, theme settings page, Dark / Heritage Green / High Contrast themes, preference database, organization-wide policy, sync API.

## Known hard-coded colours remaining
Earlier layers still contain literal colours in inline styles (e.g. some login and onboarding elements, v0.9.5 agent panels). Modern Light overrides the visible ones; a full sweep to tokens is a follow-up before a second theme ships.
Measured on the candidate: 343 literal colour values remain in earlier layers (12 of them in inline `style` attributes); the Modern Light layer itself has 38, all inside foundation-token definitions and the two rgba overlays. Status: PARTIAL.
