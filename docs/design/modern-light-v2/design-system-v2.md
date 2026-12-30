# B. Revised Design System — Modern Light v2 (MERANTI brand aligned)

Status: **PROPOSED — CEO design review.** Palette and type follow the Notion Brand Guidelines Ver.0.1, which are themselves DRAFT/PROPOSED. This Preview does not constitute corporate-identity approval.

## 1. Palette reconciliation (explicit)
| Role | v1 Modern Light (historical) | v2 (Notion brand) |
|---|---|---|
| Primary brand / primary button | Pine `#0F3D32`, Green `#176B53` | **Forest `#213F35`** (hover Deep Ink `#172A25`) |
| Body text | `#1F1F1F` | **Deep Ink `#172A25`** |
| Selected / tint | Mint `#E8F2EB` | Forest tint `#E8EEE9` (derived) |
| Sidebar ground | `#F4F7F5` | **Ivory `#F6F4EC`** |
| Accent | — | **Copper Text `#8A5F36`** (labels, Connect), **Meranti Copper `#B08055`** graphics only |
| Dividers | grey | **Sage `#849B8B`** (graphics only, never text) |

The v1 names (`--brand-pine`, `--brand-green`, `--brand-mint`, `--pine`, `--green`, `--mint`) still exist but now **resolve to the brand tokens**, so earlier layers keep working and there is one colour system, not two.

**Adaptation for a dense application:** the guideline’s 60/25/10/5 proportion (Ivory/Forest/Deep Ink/Copper) is a marketing reference. In the product, the work area stays white/near-white (`#FFFFFF` / `#FAFAF7`) for legibility; Ivory is limited to the sidebar and login visual; Forest is used for primary actions, active states and headings accents; Copper only as a restrained accent (priority eyebrow, Connect icon/label, login eyebrow).

**Brand vs status:** Copper never means “warning”. Status colours are unchanged semantic tokens (success green, warning amber `#7A5215`/`#FFF6E8`, danger red, info blue, neutral) and always carry a text label (test V2-01 checks warning ≠ copper).

## 2. Tokens (in `<style id="meranti-modern-light">`)
- Foundation: `--brand-forest`, `--brand-deep-ink`, `--brand-ivory`, `--brand-copper`, `--brand-sage`, `--brand-copper-text`, derived `--brand-forest-600`, `--brand-forest-tint(-strong)`; neutrals `--neutral-0…900`; status sets; spacing 4–48; radius 6/8/12/16; motion 150/200 ms.
- Semantic: `--color-background`, `--color-surface`, `--color-text-primary|secondary|strong|accent`, `--color-border(-strong)`, `--color-action-primary(-hover)`, `--color-focus-ring` (Forest), `--color-nav-*`.
- Component: sidebar 248/68 px, header 56 px, button 40/32 px, input 40 px, table row 48 px.

## 3. Contrast (computed, WCAG 2.x)
| Pair | Colours | Ratio |
|---|---|---|
| Body text / background | #172a25 on #fafaf7 | 14.4:1 |
| Body text / surface | #172a25 on #ffffff | 15.1:1 |
| Secondary text / background | #56645c on #fafaf7 | 6.0:1 |
| Nav text / Ivory sidebar | #34433b on #f6f4ec | 9.5:1 |
| Active nav / forest tint | #213f35 on #e8eee9 | 9.8:1 |
| Button text / Forest | #ffffff on #213f35 | 11.5:1 |
| Copper Text / surface | #8a5f36 on #ffffff | 5.6:1 |
| Copper Text / Ivory | #8a5f36 on #f6f4ec | 5.1:1 |
| Warning text / warning bg | #7a5215 on #fff6e8 | 6.4:1 |
| DEMO tag | #ffffff on #7a5215 | 6.9:1 |
| Focus ring / background | #213f35 on #fafaf7 | 11.0:1 |
| Meranti Copper (graphics only) | #b08055 on #ffffff | 3.5:1 |
| Sage (dividers only) | #849b8b on #f6f4ec | 2.7:1 — never text |

## 4. Typography
Stack: Inter → system-ui → Noto Sans JP → Hiragino Sans / Yu Gothic → Arial. **Inter and Noto Sans JP are not bundled** (the demo’s CSP blocks external font CDNs); browsers without them installed show the system fallback. Self-hosting the OFL font files is a follow-up decision.
Scale: page title 26 px (24 mobile), section 18–20 px, card title 15–17 px, body 14 px, table 13.5 px, labels 13 px, supporting 12–13 px; nothing visible below 12 px (ML-08). Sentence case; brand names kept as MERANTI / MERANTI OS / MERANTI Connect.

## 5. Layout and components
- **Header:** left = breadcrumb; right = workspace chip, EN/BM/日本語, **Demo controls** (one disclosure, dashed amber), account menu (avatar → name, role, organization, Sign out).
- **Demo status strip:** one 30 px line (“DEMO · Synthetic data · simulated integrations · MERANTI is not a certification authority”) with “What is simulated?” disclosure containing the full limits text.
- **Sidebar:** top-level groups with outline icons; only the active group is expanded; other groups expand on demand (`aria-expanded`), without navigation; active page = tint + 2 px Forest inset bar + `aria-current`; collapsed rail keeps `aria-label`/`title`. Expansion is in-memory UI state only.
- **Popovers:** Escape closes and returns focus to the trigger; outside click closes.
- **Buttons:** one primary (Forest) per area; secondary outlined; disabled grey; 40 px (44 px touch on mobile).
- **Tables:** 40 px header, 48 px rows, sentence-case 12.5 px headers, row actions aligned; Review Inbox emphasises Verify over Exclude.
- **Cards:** 1 px border, 12 px radius, no shadow; nested-card wrappers avoided in the request workspace.
- **Mobile (≤760 px):** brand + Menu row, one tools row (language, demo, account), compact demo strip, then content; drawer shows top-level groups with the active one open.

## 6. Future user-selected themes (not implemented)
Only Modern Light ships; no picker or fake options. A future theme = a new `[data-theme="…"]` block that re-assigns foundation/semantic tokens (Heritage Green, Dark, High Contrast). The preference would live per user, independent of business state: client key alongside `meranti-ui-sidebar` for the demo, and a `user_preferences.theme` field (server, per user, not per organization) in a production build; permissions and data never depend on the theme. Remaining blocker: ~340 hard-coded colours in earlier layers (see v1 theme-architecture.md) must move to tokens before a dark theme is viable.
