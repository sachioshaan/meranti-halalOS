# 05 · Actual test results

Environment: cloud dev container, Linux, Node v22.23.5, Playwright (Chromium, pre-installed build), local static server `tests/serve.mjs` applying the `vercel.json` headers (CSP included). Runs: 2026-12-21 ~08:20 UTC (baseline) and ~08:48 UTC (candidate). Raw logs: `logs/baseline-36b4a51/`, `logs/candidate/`.

Command per suite: `npm run <suite>`; browser suites after `node tests/serve.mjs 8095 &` and `node tests/serve.mjs 8096 &`, with `BASE=http://localhost:8096/` where the suite expects it (same as `.github/workflows/pr-ci.yml`).

| Suite | Historical (Dec 11) | Baseline 36b4a51 executed / pass / fail | Candidate bc468bb executed / pass / fail |
|---|---:|---:|---:|
| test:gate | 33 | 33 / 33 / 0 | 33 / 33 / 0 |
| test:onboarding | 39 | 39 / 39 / 0 | 39 / 39 / 0 |
| report:onboarding (e2e part) | 17 | 17 / 17 / 0 | 17 / 17 / 0 |
| test:regression | 95 | 95 / 95 / 0 | 95 / 95 / 0 |
| test:v010 | 82 | 82 / 82 / 0 | 82 / 82 / 0 |
| test:studio | 20 | 20 / 20 / 0 | 20 / 20 / 0 |
| test:m309 | 22 | 22 / 22 / 0 | 22 / 22 / 0 |
| test:modern-light | 12 | 12 / 12 / 0 | 12 / 12 / 0 |
| test:modern-light-v2 | 12 | 12 / 12 / 0 | 12 / 12 / 0 |
| test:restore-core | 24 | 24 / 24 / 0 | 24 / 24 / 0 |
| test:assistant | 47 | 47 / 47 / 0 | 47 / 47 / 0 |
| test:assistant-fix | 22 | 22 / 22 / 0 | 22 / 22 / 0 |
| test:hdi-parsers | 11 | 11 / 11 / 0 | 11 / 11 / 0 |
| test:m1211 | 73 | 73 / 73 / 0 | 73 / 73 / 0 |
| test:extension | 8 | 8 / 8 / 0 | 8 / 8 / 0 |
| **test:client-ready (new)** | — | — | **33 / 33 / 0** |
| **Total** | 517 (historical) | **517 / 517 / 0** | **550 / 550 / 0** |

Skipped: 0. Blocked: 0 among the suites above. Not run (BLOCKED by environment or scope): Firefox / WebKit / Edge, hosted Preview smoke test (see PR), manual connector walk-through, the historical QA-001–004 "244 screen transitions" (no test files exist in the repo for them — inventory only).

One intermediate failure during development (regression VER-01: build panel dropped the "Product demo" / "Onboarding module" labels) was fixed in the code, not by changing the test.

`report:onboarding` runs the 39 onboarding unit tests again plus 17 browser checks; only the 17 are counted above to avoid double counting.

CI on GitHub runs the same list on the PR (and, after this change, on every push to main). The CI job URL and its SHA are recorded in the PR once the run finishes; a local pass is not a CI pass.

Console / page errors: none (CR-H1). External network requests: none (CR-H2). Dependency audit: run in CI as report-only.
