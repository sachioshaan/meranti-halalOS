# 01 — Baseline verification

| Item | Result |
|---|---|
| GitHub `main` | `edb4b0c9424899dcc58e41ed848dd2c6116b9054` (merge of PR #11, Restore Core Halal OS) |
| Production alias | Stated by the CEO as `edb4b0c` (last verified). This cloud session cannot open meranti-demo.vercel.app (robots / proxy), so it was **not re-verified from here**. |
| Reference vs latest | Identical: the reference commit is the latest `main`; nothing older was restored. |
| Feature branch | `feature/meranti-assistant` from `edb4b0c` |

## Existing functionality inventoried
- **Application Management** (Restore Core Halal OS): canonical `D.v02.applications`, New/Renewal/Amendment, readiness (`rsReadiness`), company approval templates (`approvalTemplates`), package/filing, simulated MYeHALAL handoff, MyHALALINGREDIENTS lookup, e-Cert record (`integrationEvents`, `myhi`, `ecerts`).
- **Master data**: organizations (`orgs`, `D.tenancy`), facilities (`rsFacilities`), supplier products (`products`), ingredients, BOM, documents, tasks, audit (`v02Audit`).
- **Controlled import**: Data Management staging `v07Stage` → Review Inbox `v07Approve` (QA/HE) → `v07Publish` (HE, stale-review and duplicate guards).
- **AI Assistant group**: only "AI Assistant projects" (`agentprojects`) plus contextual "Ask MERANTI" panels.
- **Permissions**: `mxMember`, `mxCan`, nav-derived tab access (`v06AllowedTab`).

## Baseline test run (on `edb4b0c`, 2026-12-09, local Chromium via Playwright, `tests/serve.mjs`)
| Suite | Command | Result |
|---|---|---|
| Gate | `npm run test:gate` | 33 / 33 |
| Onboarding unit | `npm run test:onboarding` | 39 / 39 |
| Regression | `node tests/serve.mjs 8095` + `npm run test:regression` | 95 / 95 |
| v0.10.0 | `BASE=http://localhost:8096/ npm run test:v010` | 82 / 82 |
| Studio | `npm run test:studio` | 20 / 20 |
| M309 | `npm run test:m309` | 22 / 22 |
| Modern Light | `npm run test:modern-light` | 12 / 12 |
| Modern Light v2 | `npm run test:modern-light-v2` | 12 / 12 |
| Restore core | `npm run test:restore-core` | 24 / 24 |
| Onboarding e2e | `npm run report:onboarding` | 17 / 17 |
| **Total** | | **356 / 356**, 0 skipped |
