# 09 Test results, Ver 2.6

Code tested: `1c07b8a`. Later commits on this branch contain documents only. Date: 28 December 2026.

| Suite | Checks | Passed | Failed | Skipped | Seconds |
|---|---|---|---|---|---|
| test:gate | 34 | 34 | 0 | 0 | <1 |
| test:onboarding | 39 | 39 | 0 | 0 | <1 |
| report:onboarding (browser part) | 17 | 17 | 0 | 0 | 3 |
| test:hdi-parsers | 11 | 11 | 0 | 0 | 1 |
| test:regression | 95 | 95 | 0 | 0 | 11 |
| test:v010 | 82 | 82 | 0 | 0 | 20 |
| test:studio | 20 | 20 | 0 | 0 | 11 |
| test:m309 | 22 | 22 | 0 | 0 | 1 |
| test:modern-light | 12 | 12 | 0 | 0 | 10 |
| test:modern-light-v2 | 12 | 12 | 0 | 0 | 1 |
| test:restore-core | 24 | 24 | 0 | 0 | 3 |
| test:assistant | 47 | 47 | 0 | 0 | 4 |
| test:assistant-fix | 22 | 22 | 0 | 0 | 8 |
| test:m1211 | 73 | 73 | 0 | 0 | 8 |
| test:extension | 8 | 8 | 0 | 0 | 1 |
| test:client-ready | 33 | 33 | 0 | 0 | 4 |
| test:experience | 32 | 32 | 0 | 0 | 10 |
| test:completion | 59 | 59 | 0 | 0 | 25 |
| test:journeys | 121 | 121 | 0 | 0 | 53 |
| **test:v26 (new)** | 138 | 138 | 0 | 0 | 23 |
| **Total** | **901** | **901** | **0** | **0** | |

Baseline `01ed5ed`, same machine and day: 763 of 763. Raw output: `logs/baseline-01ed5ed/` and `logs/candidate-1c07b8a/`. Suites ran three at a time. No automatic retry is used.

## Failures during development

| Run | Failed | Cause | Correction |
|---|---|---|---|
| Existing suites, first candidate | client-ready 1 | Two Malay words missing | Words added |
| Same | experience 2 | The renewal rule now asks for the previous expiry; the second failure followed from the first | A step for the person was added to the test |
| New suite, first run | 2 of 125 | Facility field free text (program); open dialog (test) | Both corrected |

## Changed expectations in existing tests

| Test | Change |
|---|---|
| CR-A08-1, EXP-REL | Version label Ver 2.6 |
| EXP J1 | One added step, see 06. No check removed |

## Limits

- Tests that prepare a state directly are marked "(prepared state)", calls without the page "(direct call)", and a forced storage error "(fault injected)".
- Locally only Chromium was available. Firefox, WebKit and Edge run in CI: [checks on PR 20](https://github.com/Qbone1124/meranti-demo/pull/20/checks). The first complete run ([52247564789](https://github.com/Qbone1124/meranti-demo/actions/runs/52247564789), code `1f73001`) failed one check in every browser: a 3px sideways scroll at 360px in Malay, caused by the wider fonts on the CI machines. It was reproduced locally, fixed in `1c07b8a`, and is now covered by its own check.
- WebKit is not Safari on a device. No real phone was used.
- No halal expert, native Malay speaker or customer has tested this version.
