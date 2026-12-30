# 09 Test results, Ver 2.7

Code tested: `fd1cdc0`. Later commits on this branch contain documents only. Date: 28 December 2026. Chromium, Playwright from the build environment, three suites at a time, no automatic retry.

| Suite | Checks | Passed | Failed | Skipped | Seconds |
|---|---|---|---|---|---|
| test:gate | 34 | 34 | 0 | 0 | 0 |
| test:onboarding | 39 | 39 | 0 | 0 | 1 |
| test:hdi-parsers | 11 | 11 | 0 | 0 | 0 |
| report:onboarding | 17 | 17 | 0 | 0 | 3 |
| test:regression | 95 | 95 | 0 | 0 | 11 |
| test:m309 | 22 | 22 | 0 | 0 | 1 |
| test:studio | 20 | 20 | 0 | 0 | 11 |
| test:modern-light | 12 | 12 | 0 | 0 | 10 |
| test:modern-light-v2 | 12 | 12 | 0 | 0 | 1 |
| test:restore-core | 24 | 24 | 0 | 0 | 3 |
| test:assistant | 47 | 47 | 0 | 0 | 4 |
| test:v010 | 82 | 82 | 0 | 0 | 20 |
| test:assistant-fix | 22 | 22 | 0 | 0 | 8 |
| test:m1211 | 73 | 73 | 0 | 0 | 8 |
| test:client-ready | 33 | 33 | 0 | 0 | 5 |
| test:experience | 32 | 32 | 0 | 0 | 10 |
| test:completion | 59 | 59 | 0 | 0 | 25 |
| test:v26 | 138 | 138 | 0 | 0 | 25 |
| test:journeys | 121 | 121 | 0 | 0 | 57 |
| **test:v27 (new)** | 323 | 323 | 0 | 0 | 78 |
| test:extension | 8 | 8 | 0 | 0 | 1 |
| **Total** | **1224** | **1224** | **0** | **0** | |

Ver 2.6 on the same machine: 901 of 901. Raw output: `logs/candidate-fd1cdc0/`. CI in Firefox, WebKit and Edge: see [checks on PR 21](https://github.com/Qbone1124/meranti-demo/pull/21/checks)

## Failures during development

| Run | Failed | Cause |
|---|---|---|
| New suite, first run | 15 of 279; several groups stopped early | Two older faults, three new faults (see 02), a missing fixture and errors in the test itself |
| New suite, second run | 2 of 320 | The result form asked for tests the plan did not need |
| Existing suites, first candidate | 1 of 138 in test:v26 | Choosing the premises company changed data |

All were corrected in the program or in the test. No assertion was removed.

## Changed expectations in existing tests

CR-A08-1 and EXP-REL expect the label Ver 2.7. Nothing else changed.

## Limits

- Preview (B-E2E14): only the local copy was tested. The hosted Preview asks for a Vercel sign-in.
- WebKit is not Safari on a device. Phone widths are emulated.
- No halal expert, native Malay speaker or customer has tested this version.
- `npm audit` runs in CI as a report. There is no build step.
