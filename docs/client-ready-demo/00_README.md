# Client-ready demo stabilization (R2, 2026-12-21)

Synthetic demo candidate for CEO review — not a real-data or production release.

| # | Document |
|---|---|
| 01 | [PM implementation report](01_PM_IMPLEMENTATION_REPORT.md) — base vs candidate, sources, package progress |
| 02 | [Defect register](02_DEFECT_REGISTER.md) |
| 03 | [Coverage matrix](03_COVERAGE_MATRIX.md) — OS/CN/SC/MA/HDI/INT, QA-006–019, 15 roles, J1–J3 |
| 04 | [UX, localization, brand](04_UX_LOCALIZATION.md) + `screenshots/before|after` |
| 05 | [Test results](05_TEST_RESULTS.md) + `logs/` |
| 06 | [Track B backend design (B01–B15)](06_TRACK_B_BACKEND_DESIGN.md) |
| 07 | [Release gate and manifest](07_RELEASE_GATE.md) |
| 08 | [Client demo playbook](08_CLIENT_DEMO_PLAYBOOK.md) |
| 09 | [CEO decisions](09_CEO_DECISIONS.md) |
| 10 | [Halal Operations dispositions](10_HALAL_OPS_DISPOSITIONS.md) |
| 11 | [Proposed Notion text](11_NOTION_UPDATE_PROPOSAL.md) |
| 12 | [CEO report (Japanese)](12_CEO_REPORT_JA.md) |

Code: `public/client-ready/` (layer, BM strings, CSS), small edits in `public/index.html`, `public/hdi/workflow.js`, `middleware.js`; tests `tests/client-ready.e2e.mjs`, `tests/cr-screens.mjs`; CI `.github/workflows/pr-ci.yml`.
