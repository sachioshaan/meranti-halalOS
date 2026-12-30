# MERANTI platform Ver 2.3 candidate: Client-Ready Demo Completion

Specification: PM master of 2026-12-23. Base: Production Ver 2.2, `8ea43ce`. Branch `claude/project-thread-9w6d4o`, [PR 17](https://github.com/Qbone1124/meranti-demo/pull/17), Vercel Preview only.
Not approved for merge or Production. Synthetic data only. MYeHALAL, MyHALALINGREDIENTS, e-Cert and the mock portal are simulations.

| File | Content |
|---|---|
| 01_BASELINE_DELTA | Verified starting point, defects reproduced, difference from Production |
| 02_ISSUE_REGISTER | FIX-01 to 30, PM-230 to 242 and earlier IDs |
| 03_COVERAGE_MATRIX | Bible IDs, roles, schemes, HOP and QA items |
| 04_UX_ACCEPTANCE | Before and after, widths, languages, keyboard |
| 05_JOURNEYS_E2E | J1 to J6 and Sync, step by step |
| 06_TECHNICAL_REPORT | Ownership, migration, overrides, guards, CSP |
| 07_REQUIREMENT_MATRIX | Nine schemes with sources and open expert questions |
| 08_BACKEND_PREPARATION | ERD, architecture, API contracts, migration, phases |
| 09_TEST_RESULTS | Suites, counts, commits, browsers |
| 10_CLIENT_DEMO_PLAYBOOK | Three demo scripts and the user test protocol |
| 11_RELEASE_PACK | Release gate, release notes, Notion text (EN and JA) |
| 12_CEO_REPORT_JA | Japanese final report |

Run it: `npm ci`, `node tests/serve.mjs 8096`, then `BASE=http://localhost:8096/ npm run test:journeys` and `npm run test:completion`.
