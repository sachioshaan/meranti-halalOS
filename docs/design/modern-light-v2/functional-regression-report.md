# D. Functional Regression Report — Modern Light v2

## Baseline (before any change) — PR #9 head `d14d403`
| Suite | Command | Result |
|---|---|---|
| Gate (middleware) | `npm run test:gate` | 33/33 |
| Onboarding unit | `npm run test:onboarding` | 39/39 |
| Regression | `npm run test:regression` (server :8095) | 95/95 |
| v0.10.0 scenarios | `BASE=http://localhost:8096/ npm run test:v010` | 82/82 |
| Studio flow | `npm run test:studio` | 20/20 |
| M309 | `npm run test:m309` | 22/22 |
| Modern Light | `npm run test:modern-light` | 12/12 |
| Onboarding e2e | `npm run report:onboarding` | 17/17 |
| **Total** | | **320/320** |

## After (this branch, final code)
| Suite | Result |
|---|---|
| Gate | 33/33 |
| Onboarding unit | 39/39 |
| Regression | 95/95 |
| v0.10.0 | 82/82 |
| Studio | 20/20 |
| M309 | 22/22 |
| Modern Light | 12/12 |
| **Modern Light v2 (new)** `npm run test:modern-light-v2` | **12/12** |
| Onboarding e2e | 17/17 |
| **Total** | **332/332** |

Plus a syntax check of all 15 inline scripts. The PR CI workflow runs the same suites (v2 added).

## Test expectation changes (spec-driven, not to hide regressions)
- `ML-02` background token `#fafbf9` → `#fafaf7`, and `ML-04` sidebar colour `rgb(244,247,245)` → `rgb(246,244,236)` (Ivory): the v2 spec replaces the palette with the Notion brand palette. Commented in the test.
- No other existing expectation was changed.

## What protects the business behaviour
- No function that mutates data, checks permissions or changes status was edited. v2 only (a) changes CSS tokens/rules, (b) re-renders the shell, (c) re-arranges already rendered markup for the dashboard, request detail, onboarding action bar and login (same nodes, ids and inline handlers), (d) moves the existing demo-controls element into the header.
- Tests that exercise those flows still pass: role/company switching (UX-15, SEC/IA in m309), onboarding (studio 20, onboarding e2e 17, UX-10), imports/review/publish (m309 DATA), Connect grants/delivery/revocation (v010 scenarios A–G), CAPA (UX-12), language switching and form retention (UX-02, UX-08, I18N-02), persistence/reset (F05), build info (VER-01), audit (m309 FLOW).
- Accessibility: axe-core WCAG 2.2 A/AA — 0 violations on 12 screens × EN/JA/BM (ML-09); 0 serious/critical on the v0.10.0 screens incl. the open demo-controls popover (UX-03) and 10 key screens (UX-16). Keyboard: popovers close with Escape and return focus; skip link, landmarks, `aria-current`, `aria-expanded` kept. **No real screen-reader session was performed.**
- Responsive: no horizontal overflow at 360/390/768/1024/1280/1440 px (ML-11, UX-01).

## Failures and corrections during the work
- Dashboard re-arrangement first used `:scope>` on a DocumentFragment (matched nothing; layout unchanged) → switched to child filtering.
- Onboarding Continue sat inside an inner wrapper so it did not move last → wrapper flattened with `display:contents`.
- Demo popover inner padding was overridden by an older `.mx-persp>div` rule → specific override.
No suite failed on the final code. Remaining blockers: none for review; brand asset and CEO decisions listed in the CEO review.
