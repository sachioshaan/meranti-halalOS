# Source-to-test traceability — Ver.0.10.0 candidate

Commands (run from the repository root, Chromium via Playwright, CSP applied by `tests/serve.mjs`):

```
node tests/serve.mjs 8096 &
node tests/middleware.test.mjs                               # gate: 33 checks
BASE=http://localhost:8096/ node tests/demo.e2e.mjs          # regression (pre-existing suite, 95 checks)
BASE=http://localhost:8096/ node tests/v010.e2e.mjs          # v0.10.0 acceptance (82 checks)
```

Machine-readable results: `tests/results/latest.json` (regression), `tests/results/v010-latest.json` (acceptance), `tests/results/v010-i18n-ms-missing.json` (Malay coverage). Human-readable: the matching `.md` files. Screenshots: `tests/results/screenshots/`.

Gate tests (`tests/middleware.test.mjs`) map to MER-002 / SEC-01 (fail-closed a–f, rotation, tamper, expiry, rate limit, redirect, body limits).

Regression tests whose expectation was updated because this release changes the behaviour on purpose (diff in `git log -p tests/demo.e2e.mjs`): E03 (connect path now has an evidence-review step), UX-03 (legacy overview removed), UX-04 (date vocabulary), UX-06 / UX-07 (blocker wording), UX-12 (7-step CAPA), UX-13 (`mxAgentAsk`), VER-01 (build info inside Demo controls), B04 (exact Mode C message). No test was skipped or disabled.

## v0.10.0 acceptance suite (`tests/v010.e2e.mjs`)
