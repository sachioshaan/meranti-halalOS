# 09 Test results

Candidate code: **`09f0f21`**. Later commits on the branch change only files in `docs/`. Raw logs: `logs/candidate-09f0f21/`; baseline logs: `logs/baseline-8ea43ce/`.

| Run | Executed | Passed | Failed | Skipped |
|---|---|---|---|---|
| Baseline `8ea43ce`, local Chromium | 582 | 582 | 0 | 0 |
| Candidate `09f0f21`, local Chromium | 761 | 761 | 0 | 0 |

761 = 582 existing checks + 59 completion + 120 journey checks. Repeated runs in other browsers are not added.

| Suite (`npm run …`) | Checks | Suite | Checks |
|---|---|---|---|
| test:gate | 33 | test:assistant | 47 |
| test:onboarding | 39 | test:assistant-fix | 22 |
| report:onboarding (browser part) | 17 | test:hdi-parsers | 11 |
| test:regression | 95 | test:m1211 | 73 |
| test:v010 | 82 | test:extension | 8 |
| test:studio | 20 | test:client-ready | 33 |
| test:m309 | 22 | test:experience | 32 |
| test:modern-light | 12 | **test:completion** | 59 |
| test:modern-light-v2 | 12 | **test:journeys** | 120 |
| test:restore-core | 24 | | |

Changed expectations in existing suites: only the release label (CR-A08-1 and EXP-REL: Ver 2.2 to Ver 2.3).

## Browsers (journeys 120 and completion 59)

| Browser | Where | Result |
|---|---|---|
| Chromium | local and CI | 120 and 59 passed |
| Firefox | CI | 120 and 59 passed |
| WebKit (Playwright build, not Safari on a device) | CI | 120 and 59 passed |
| Microsoft Edge | CI | 120 and 59 passed |
| Safari, iPhone, Android devices | | not run |

In WebKit, one keyboard check is relaxed: WebKit does not move Tab to buttons by default, so reaching a dashboard card with Tab is not asserted there.

## CI history

| Commit | Result |
|---|---|
| `5c54d7f` ([run](https://github.com/Qbone1124/meranti-demo/actions/runs/51288957989)) | Firefox, WebKit and Edge passed. Main job failed: restore-core F-OS-01 counted 18 rows instead of 9, because the new scheme references were a second table. Corrected in the product; the test was not changed |
| `09f0f21` | All four jobs passed ([run](https://github.com/Qbone1124/meranti-demo/actions/runs/51290223867)) |

## Preview

Vercel reports the deployment as Ready. The page asks for a Vercel sign-in, so no test ran on the deployed Preview from here. The protection was not bypassed. **Open gate:** a person with access opens the Preview and runs playbook A, steps 3, 4 and 8, and B, steps 1 to 3.

## What the numbers do not say

They show that the demo behaves as specified on fictional data. They are not a security test of a server, a legal check, an expert review or a user test. Checks marked "direct call" call a function on purpose, to prove that the guard is not only a hidden button.
