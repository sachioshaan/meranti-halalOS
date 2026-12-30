# 01 Baseline and delta

## Verified before any change (2026-12-23)

| Item | Result |
|---|---|
| Production `/__build` | commit `8ea43cedb2874ef5ed62dc00392bfa70c2d8cd1d`, branch `main`, release "MERANTI platform Ver 2.2" |
| `origin/main` | same commit |
| Full suite on that commit | 582 of 582 passed (`logs/baseline-8ea43ce/`) |
| AGENTS.md | not present in the repository |

Older documents state 550, 581 or 582 tests. Each number belongs to its own commit: 550 at Ver 2.1, 581 before the logo change, 582 at `8ea43ce`.

## Defects reproduced on the baseline

| Defect | Evidence | State |
|---|---|---|
| A new company that chose "I am preparing a first application" could not open Applications: "Cannot read properties of undefined (reading 'legacyMenu')" | runtime on `8ea43ce` | Fixed, J2 |
| `verifyTraining` had no role or owner check | direct call | Fixed, AT-08 |
| The supplier could see counts of the buyer's private records | runtime | Fixed, J4 |
| Legacy CSV and activity export were not limited to the active company | direct call | Fixed, AT-09 |
| An independent CAPA could not be completed through the interface | runtime | Fixed, J4 |
| Acknowledging a regulation applied to every company | runtime | Fixed |
| Connect receipts counted as "missing evidence" in readiness | J1 | Fixed |
| A connector session with a stale package had no way back | J1 | Fixed |

These are defects of a browser demo with fictional data. No real data was exposed.

## Difference from Production

- New layer `public/client-ready/v23.js` and `v23.css`, loaded after `cx.js`.
- Corrections inside `public/index.html`, `public/hdi/workflow.js`, `public/connector/connector-app.js`, `cx.js`, `cr.js`.
- Release label "MERANTI platform Ver 2.3" in the build panel and in `/__build`.
- New suites `test:journeys` and `test:completion`; CI adds Firefox, WebKit and Edge.
- Unchanged: extension host permissions, `vercel.json`, the access gate, all existing routes, roles and grants.
