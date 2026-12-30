# Current Architecture (task T0.1)

Source inspected: the zip `references/archive/meranti-demo-main.zip` (MERANTI platform Ver 2.8; the Update Log names commit `b3ebdcc`, which cannot be verified because the zip has no git history). Date: 30 Dec 2026.
Scope: describe what exists today so the rebuild can reuse it. The rebuild decision is in `DECISIONS.md` (D-01).

## 1. Deployment and runtime

| Item | Finding |
|---|---|
| Hosting | Vercel. Production from `main`, Preview from other branches. |
| Build | None. `vercel.json` has `framework: null`, `buildCommand: ""`, `outputDirectory: public`. |
| Server code | `middleware.js` only (Vercel Routing Middleware). Optional password gate with HMAC-signed 12-hour session cookie. Open when `DEMO_PASSWORD` is unset. If set, it needs `DEMO_COOKIE_SECRET` (min 32 chars) and fails closed (503) otherwise. Endpoints `/__login`, `/__logout`, `/__build`. |
| Headers | `vercel.json` sets CSP (`script-src 'self' 'unsafe-inline'`), `nosniff`, `X-Frame-Options: DENY`, no-store, noindex. |
| Dependencies | Runtime: `@vercel/functions`. Dev: `axe-core`. Playwright is installed ad hoc in CI (1.63.0). |
| Stale metadata | `package.json` says version 0.9.5 and the README says the default password is `1124`. `middleware.js` has no built-in password. The README is out of date. |

## 2. Application shape

- **Framework:** none. Not Next.js, React or any module system.
- **Main app:** `public/index.html`, 838 KB, 3,327 lines (longest line about 9,900 characters). 17 inline script blocks, 623 function declarations, 211 inline `onclick` handlers.
- **External scripts** loaded by `<script src>`: `vendor/mx-xlsx.js`, `regulatory/*` (7 files), `hdi/*` (2), `connector/*` (5), `client-ready/*` (6).
- **Layering:** features were added as later scripts that override earlier functions. Per `docs/CURRENT_IMPLEMENTATION_AUDIT.md` (written at an earlier version), 17 functions were captured and reassigned and 6 were declared twice. Counts for Ver 2.8 are not re-measured.
- **Onboarding Studio** (`public/onboarding/`): a separate, cleaner module with `core/` (adapter, csv, importers, mapping, policy, service, storage, util, xlsx, zip) and `ui/` (app, i18n). It has its own storage key and unit tests (`onboarding-studio/tests`).

### Inline script blocks in `index.html` (size in characters)

| Block id | Size | Content (from the audit doc and script ids) |
|---|---|---|
| `meranti-core` | 15,504 | shared rules module |
| `meranti-core-journeys` | 8,256 | journey support |
| (no id) main | 208,807 | Ver 0.6 seed, legacy screens, `D.v02` workflow, import staging, navigation, `render()` |
| (no id) | 30,893 / 21,807 / 19,246 | registration (r08), demo gate (r071), documents/OCR loaders (r09) |
| `v095-preservation-extension` | 23,838 | simulated connectors, derived tasks and alerts, Agent Projects |
| `r10-sample-fill` | 1,436 | one-click sample values for onboarding ("Fill with Demo Data") |
| `meranti-v010` | 105,458 | v0.10 features |
| `meranti-r15-studio` | 14,228 | Studio integration |
| `meranti-m309-core` | 17,272 | m309 core |
| `meranti-core-restore`, `-restore-d` | 67,714 / 18,942 | tenancy, restored application workspace |
| `meranti-assistant` | 112,881 | MERANTI Assistant MA01 to MA04 (deterministic, no LLM) |
| `meranti-modern-light-shell` | 15,851 | shell, theme, sidebar |
| `meranti-init` | 1,188 | first render |

## 3. Browser-local state (what the database must replace)

| Store | Where | Content |
|---|---|---|
| `localStorage['ai-halal-v06-data']` | `index.html` | `{appsVersion:6, data:D}`. One global object `D` holds all business data. |
| `sessionStorage['ai-halal-v06-ui']` | `index.html` | UI state `S` |
| `localStorage['meranti-ui-sidebar']` | modern-light shell | sidebar collapsed or expanded (UI preference only) |
| `localStorage['meranti.onboardingStudio.v0_1']` and `...ui` | Onboarding Studio | Studio state and UI state |

Only 4 `fetch` calls exist: `/samples/hdi/manifest.json`, sample files, and `/__build` (twice). There is no API and no IndexedDB.

Sub-stores inside `D` (from the audit doc, at an earlier version): `D.v02` (authoritative domain: organizations, relationships, supplier products, buyer ingredients, BOM, applications, documents, requests, evidence, grants, deliveries, impacts, reviews, tasks, audit), `D.v02.migration` (import staging), `D.registration`, `D.v095.organizations[...]` (connector records, derived tasks and alerts), `D.tenancy` (organizations, facilities, demo users, memberships), plus legacy `D.tasks`, `D.ingredients`, `D.docs`, `D.capas`, `D.applications`, `D.network`, `D.v08`, `D.pilot82`, `D.e2Pilot`.

Identity: 13 hard-coded personas. Authorization checks (for example `v02Act`) run in the browser. There is no server-enforced security.

## 4. Modules and the requirement IDs they serve

Mapping is from the Bible and TSD module registries. Depth varies and is `VALIDATION REQUIRED`; this table says where the code lives, not that a requirement is accepted.

| Code area | Files | Serves |
|---|---|---|
| Core OS screens and `D.v02` workflow | `index.html` main + `meranti-core*` | OS01 to OS24 (variable depth), CN01 to CN12 |
| Registration and onboarding | `index.html` r08/r071/r09, `public/onboarding/` | OS02, OS03, OS23, HDI |
| Historical Data Import | `public/hdi/parsers.js`, `workflow.js`, `public/samples/hdi/` | HDI01 to HDI07, OS11, OS23 |
| Assistant | `meranti-assistant` block | MA01 to MA04 |
| Regulatory and industry records | `public/regulatory/*` (companies, core, integrate, rules, types-common, types-industry, ui) | SC01 to SC09, OS04, OS24 |
| Client-ready layers | `public/client-ready/*` (cr, cx, v23, v26, i18n-ms, v26-i18n) | UX, EN/BM parity, journeys, completions |
| Browser Connector | `public/connector/*`, `public/mock-portal/*` | INT01 to INT04 (simulated) |
| Chrome extension PoC | `extension/meranti-connector/*` | INT04 |

Language: Malay strings are mainly in `client-ready/i18n-ms.js` and `v26-i18n.js`. Japanese text (character count check) appears in `index.html`, `regulatory/*`, `client-ready/*` and the Studio `i18n.js`. There is no single message catalogue, so parity has to be audited across files.

## 5. Tests and CI

- About 35 scripts in `tests/` (Playwright e2e plus Node unit tests) and `onboarding-studio/tests`. `tests/serve.mjs` serves `public/` with the `vercel.json` headers. Results are written to `tests/results/` (committed).
- CI: `.github/workflows/pr-ci.yml` runs the full sequence on Node 22 with Chromium, then the journey, completion, v26 and v27 suites on Firefox, WebKit and Edge. `npm audit` is report-only.
- Branch protection and required checks are admin settings; the workflow cannot enforce them.

### Baseline run (this repo, 30 Dec 2026, Chromium, Node 24)

| Suite | Result |
|---|---|
| gate, onboarding unit, onboarding report | exit 0 |
| regression | 95 pass, 0 fail |
| v010 | 82 / 0 |
| studio | 20 / 0 |
| m309 | 22 / 0 |
| modern-light, modern-light-v2 | 12 / 0 each |
| restore-core | 24 / 0 |
| assistant, assistant-fix | 47 / 0, 22 / 0 |
| hdi-parsers | exit 0 (Node test runner, no PASS lines counted) |
| m1211 | 73 / 0 |
| client-ready | 36 / 0 |
| experience | 32 / 0 |
| completion | 59 / 0 |
| journeys | 121 / 0 |
| v26 | 138 / 0 |
| v27 | 323 / 0 |
| **extension** | **2 pass, 1 fail.** `EXT-RUN` could not launch Chromium with the extension in this sandbox (browser closed on start). The static checks EXT-01 and EXT-02 pass. This is a sandbox limitation (extensions need a full headed Chromium); the demo's own report calls this "PARTIALLY VALIDATED". |

journeys + v26 + v27 + client-ready = 618, matching the "618/618" in the Ver 2.8 release record. Firefox, WebKit and Edge runs were not repeated here.

## 6. Findings that matter for the rebuild

1. Authorization is simulated in the browser, so server-side rules must be designed from scratch (`docs/PERMISSION_MATRIX.md` is the best input).
2. Business logic and data access are interleaved around one synchronous global `D`. A storage swap is not possible without restructuring.
3. The CSP needs `'unsafe-inline'` because of inline scripts and handlers.
4. Several parts are reusable as data or standalone code: regulatory records and rules, HDI parsers and sample library, i18n strings, connector adapter and field maps, brand assets, CSS, the Onboarding Studio core, and the test fixtures.
5. The test suites encode the expected behaviour. Their selectors depend on the current DOM, so they serve as behavioural specs, not drop-in tests.
6. Tracked files under `tests/results/` change on every run (noise in git). The rebuild should write results to an ignored path or CI artifact.
