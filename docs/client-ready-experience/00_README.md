# MERANTI platform Ver 2.2 candidate: Client-Ready Experience Completion

PM master: `MERANTI_Claude_Code_PM_Master_Ver2.2_20261223.md` (2026-12-23 MYT, not committed: internal spec).
Base: `main` = Production `8fab00a` (MERANTI platform Ver 2.1). Branch: `claude/project-thread-0fqr8n`. Code commit: `ac0cbd6`.
Status: **candidate on a PR (Preview only)**. Not merged, not released. Merging to `main` is the release and needs the CEO's explicit approval.

| # | Document | Content |
|---|---|---|
| 01 | [Baseline & delta audit](01_BASELINE_DELTA.md) | Verified SHAs, reproduced PM observations, effective owner map |
| 02 | [Issue & traceability register](02_ISSUE_REGISTER.md) | PM-200–212 with state, fix, test and remaining risk |
| 03 | [Coverage matrix](03_COVERAGE_MATRIX.md) | Roles, schemes, journeys, QA-006–019, HOP-001–020 |
| 04 | [UX acceptance](04_UX_ACCEPTANCE.md) | Before/after (1440/768/390/360), predicate parity, i18n, a11y, logo |
| 05 | [Journeys](05_JOURNEYS_E2E.md) | J1–J6 what ran end to end, what did not |
| 06 | [Technical report](06_TECHNICAL_REPORT.md) | Scoped data and migration, overrides, Track B delta |
| 07 | [Test results](07_TEST_RESULTS.md) | 582/582 local on the candidate; per-suite table; CI |
| 08 | [Release pack](08_RELEASE_PACK.md) | PR, Preview, version, gates, release-note proposal |
| 09 | [CEO report (Japanese)](09_CEO_REPORT_JA.md) | 目的・差分・完成・未完了・判断事項 |

Screenshots: `screenshots/before` (main 8fab00a) and `screenshots/after` (candidate), regenerated with `npm run screens:experience`.
Logs: `logs/baseline-8fab00a/` and `logs/candidate/` (raw output of every suite).

Boundaries kept: synthetic data only; no live AI, OCR, government system, cloud service or new endpoint; no change to
MX_MATRIX, review predicates, state machines, grants or approval rules; extension host permissions unchanged
(localhost mock only); no new inline script (CSP unchanged).
