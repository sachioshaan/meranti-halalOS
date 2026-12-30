# 08 — Test results

Tested tree: commit `de0d802` (feature/meranti-assistant), 2026-12-09, local Chromium (Playwright 1.63) against `node tests/serve.mjs` (applies vercel.json headers/CSP). Docs-only commits after it do not change code.

| Suite | Command | Before (edb4b0c) | After (de0d802) |
|---|---|---|---|
| Gate | `npm run test:gate` | 33/33 | 33/33 |
| Onboarding unit | `npm run test:onboarding` | 39/39 | 39/39 |
| Regression | `npm run test:regression` (server :8095) | 95/95 | 95/95 |
| v0.10.0 | `BASE=http://localhost:8096/ npm run test:v010` | 82/82 | 82/82 |
| Studio | `npm run test:studio` | 20/20 | 20/20 |
| M309 | `npm run test:m309` | 22/22 | 22/22 |
| Modern Light | `npm run test:modern-light` | 12/12 | 12/12 |
| Modern Light v2 | `npm run test:modern-light-v2` | 12/12 | 12/12 |
| Restore core | `npm run test:restore-core` | 24/24 | 24/24 |
| Onboarding e2e | `npm run report:onboarding` | 17/17 | 17/17 |
| **MERANTI Assistant (new)** | `BASE=http://localhost:8096/ npm run test:assistant` | — | **47/47** |
| **Total** | | **356/356** | **403/403** |

No existing test was changed, skipped or weakened. CI: `.github/workflows/pr-ci.yml` gained the `test:assistant` step.
Screenshots: `npm run screens:assistant` → `screenshots/01…10`.

## Refinement run (CEO review, 2026-12-09)
Before modification, on `2647a2c`: all 11 suites **403 / 403**, 0 failed, 0 skipped (same commands as above).
After modification, on code commit `dc6d78a` (same environment: local Chromium via Playwright 1.63, `node tests/serve.mjs 8096` and `8095`):

| Suite | Result |
|---|---|
| Gate | 33/33 |
| Onboarding unit | 39/39 |
| Regression (:8095) | 95/95 |
| v0.10.0 | 82/82 |
| Studio | 20/20 |
| M309 | 22/22 |
| Modern Light | 12/12 |
| Modern Light v2 | 12/12 |
| Restore core | 24/24 |
| MERANTI Assistant | 47/47 (RET-005 expectation updated, see 11) |
| **MERANTI Assistant FIX (new)** `BASE=http://localhost:8096/ npm run test:assistant-fix` | **22/22** |
| Onboarding e2e | 17/17 |
| **Total** | **425 / 425**, 0 failed, 0 skipped |

The FIX suite includes axe-core WCAG 2.2 A/AA on the Assistant home, file handoff, Renew, Apply and impact-assessment screens in EN/BM/JA (0 violations) and a 390 px overflow check on the same screens.
