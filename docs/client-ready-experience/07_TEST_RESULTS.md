# 07 Test results

Environment: cloud container, Node v22.23.5, Playwright Chromium 158.0.8127.88 (headless), local static server
`tests/serve.mjs` with the `vercel.json` headers (CSP), 2026-12-23 MYT. Raw output: `logs/`.

| Suite | Command | Base `8fab00a` | Candidate `ac0cbd6` | Notes |
|---|---|---:|---:|---|
| gate | `npm run test:gate` | 33/33 | 33/33 | |
| onboarding (unit) | `npm run test:onboarding` | 39/39 | 39/39 | |
| report:onboarding (e2e part) | `npm run report:onboarding` | 17/17 | 17/17 | unit 39 not double-counted |
| regression | `npm run test:regression` | 95/95 | 95/95 | |
| v010 | `npm run test:v010` | 82/82 | 82/82 | |
| studio | `BASE=… npm run test:studio` | 20/20 | 20/20 | |
| m309 | `BASE=… npm run test:m309` | 22/22 | 22/22 | |
| modern-light | `BASE=… npm run test:modern-light` | 12/12 | 12/12 | |
| modern-light-v2 | `BASE=… npm run test:modern-light-v2` | 12/12 | 12/12 | |
| restore-core | `BASE=… npm run test:restore-core` | 24/24 | 24/24 | |
| assistant | `BASE=… npm run test:assistant` | 47/47 | 47/47 | chooser click added (navigation only) |
| assistant-fix | `BASE=… npm run test:assistant-fix` | 22/22 | 22/22 | chooser click added (navigation only) |
| hdi-parsers | `npm run test:hdi-parsers` | 11/11 | 11/11 | |
| m1211 | `BASE=… npm run test:m1211` | 73/73 | 73/73 | chooser click added (navigation only) |
| extension | `BASE=… npm run test:extension` | 8/8 | 8/8 | localhost mock only |
| client-ready | `BASE=… npm run test:client-ready` | 33/33 | 33/33 | CR-A08-1 expects `MERANTI platform Ver 2.2` |
| **experience (new)** | `BASE=… npm run test:experience` | — | **32/32** | AS, APP, HDI-UX, DASH, CON-UX, DATA, J1, J2, J5, J6, PM-207, PM-209 |
| **Total** | | **550/550** | **582/582** | 0 failed, 0 skipped |

During development the first candidate run had 3 failures (regression UX-16, v010 UX-03, modern-light ML-09: colour
contrast on the dimmed dashboard reference line). The style was fixed; the assertions were not touched. The final run
above is on the committed code.

No page errors and no request outside the demo origin (EXP-00, CR-H2, FIX-SEC, M1211-00).

Not run: Firefox/WebKit/Edge (not installed here), real devices, human UAT, hosted Preview smoke (Vercel Preview URLs
are behind Vercel Authentication and not reachable from this session).

CI: `.github/workflows/pr-ci.yml` now also runs `npm run test:experience`. The PR CI run for the final commit is linked in
08 once it completes.


## Logo update (2026-12-23)

After the PM-207 logo change all 17 suites were re-run locally: 582/582 (experience 32/32; modern-light-v2 12/12 with V2-09 accepting the official asset). `tests/serve.mjs` now serves `.svg` as `image/svg+xml` (as Vercel does).
