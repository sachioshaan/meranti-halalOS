# 08 — Feature traceability and E2E

Command: `node tests/serve.mjs 8096 &` then `BASE=http://localhost:8096/ npm run test:restore-core` (also in `.github/workflows/pr-ci.yml`).
Result on commit `a228de5`: **24 / 24 PASS** (19 for Packages A–C, 5 for Package D) — run on commit `784ac01`.

| Test | Covers | Requirement |
|---|---|---|
| F-DAT-01 | one canonical store, legacy migration with traceable ids | OS05, data model |
| F-APP-01 | create New from the form, opens workspace, survives reload | OS05 |
| F-APP-02 | edit + save persists after reload, version++, history | OS05, OS20 |
| F-APP-03 | readiness derived from linked SKUs / ingredients / reviewed evidence / declarations; submit refused while open | OS05, OS07, OS08 |
| F-APP-04 | configured QA → HE approval, HE cannot jump ahead, comment required for changes, Approved for filing snapshot | OS19 |
| F-APP-05 | evidence version change after approval = stale, blocks filing; edit after approval → re-review | OS17 |
| F-APP-06 | manual filing stored as external/unverified; no e-Cert created | INT-01 boundary |
| F-APP-07 | Renewal from a filed application reuses links by reference | OS06 |
| F-ROLE-01 / F-APP-08 | Procurement cannot create or configure; supplier org has no Applications tab | permissions |
| F-INT-01 | MyHALALINGREDIENTS discrepancy blocks readiness until resolved | INT-02 |
| F-INT-02 | MYeHALAL simulated handoff → DEMO-MYEHALAL-0001; no e-Cert | INT-01 |
| F-INT-03 | e-Cert only by explicit action, human check, expiry → renewal task | INT-03, OS21 |
| F-OS-01 | 9 restored destinations open from the sidebar; scheme guide lists 9 schemes | OS04, OS13–16, OS22, OS24 |
| F-OS-02 | audit finding → own CAPA; audit closes only after CAPA closed | OS12, OS13 |
| F-OS-03 | HE adds a 3rd approval step; Procurement read-only | OS19 |
| F-OS-05 | training record added and listed | OS14 |
| F-LANG-01 | applications workspace in Japanese and Malay | languages |
| F-CN-01 | Connect request still created | CN preservation |
| F-OS-06 | facility register drives facility choice and readiness; Procurement cannot change it | OS02 |
| F-OS-04 | simulated invitations, HE/Admin only, no new identity | OS03 |
| F-OS-07 | reminder check escalates overdue tasks once, existing due dates only | OS21 |
| F-DAT-02 | restored CAPA/training not shown to another buyer org | data isolation |
| F-PREM-01 | Food Premises SC02 application end to end inside PREM-A; expired premises document refused; nothing visible to the manufacturer | OS02, OS05, SC02 |
| F-00 | no page errors | — |

Not written in this slice (prompt list): F-APP for Amendment specifically (UI path shared with Renewal), separate F-CN tests per CN01–CN12 (covered by existing regression/v010/m309 suites instead), F-INT for SSM/MHI/Drive/ERP/email (not connected / existing simulations).

## Full suite on this branch
| Suite | Command | Result |
|---|---|---|
| Gate | `npm run test:gate` | 33 / 33 |
| Onboarding unit | `npm run test:onboarding` | 39 / 39 |
| Regression | `node tests/serve.mjs 8095` + `npm run test:regression` | 95 / 95 |
| v0.10.0 | `npm run test:v010` | 82 / 82 |
| Studio | `npm run test:studio` | 20 / 20 |
| M309 | `npm run test:m309` | 22 / 22 |
| Modern Light | `npm run test:modern-light` | 12 / 12 |
| Modern Light v2 | `npm run test:modern-light-v2` | 12 / 12 |
| Onboarding e2e | `npm run report:onboarding` | 17 / 17 |
| **Restore core (new)** | `npm run test:restore-core` | **24 / 24** |
| **Total** | | **356 / 356** |

One existing expectation was changed on the CEO's decision: M309 IA-03 now expects the Food Premises Applications tab (see comment in tests/m309.e2e.mjs). No other existing expectation was changed. Two first-run failures were fixed in code, not in tests: M309 IA-03/IA-04 (premises navigation kept as in M309) and Modern Light ML-11 (legacy CAPA table overflow at 768 px → scroll container).
