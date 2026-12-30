# 00 Baseline audit

Checked on 28 December 2026 (Malaysia time), before any change.

| Item | Result | How it was checked |
|---|---|---|
| Production version | MERANTI platform Ver 2.5, commit `01ed5ed` | `/__build` on https://meranti-demo.vercel.app |
| `main` | `01ed5ed`, same as Production | `git fetch` |
| Tests on `01ed5ed` | 763 passed, 0 failed (Chromium) | Fresh local run, `logs/baseline-01ed5ed/` |
| Protection of `main` | Ruleset "Protect main" active: pull request and four CI checks | GitHub API |
| Access | Open without a password, by CEO decision | `/__build`, gate tests |
| Identities | 13 roles, 15 demo identities | Source, CR-00 |

## Defects reproduced on the baseline

| No. | Defect | Items |
|---|---|---|
| 1 | Approval and training verification used the role of the demo persona, not the role of the active membership | A007, A013, A062 |
| 2 | A verified training counted as valid after it had expired | A005, A019 |
| 3 | Evidence with an unknown expiry counted as satisfied | A005, A006, A014 |
| 4 | An unknown decision text was accepted by the approval function | A007, A064 |
| 5 | A renewal or amendment could start from a draft | A001, A004 |
| 6 | An expired certificate could be used for a renewal without any question | A002, A003 |
| 7 | A CAPA could be changed after QA had verified it, and stayed verified | A018 |
| 8 | A failed save (browser storage full) was silent | A059, A063 |
| 9 | BOM lines had no ID and could not be corrected | A016, A022 |
| 10 | The facility of an application was free text while editable | A001, A012 |
| 11 | Everyone in a company saw every facility | A012 |
| 12 | Procurement could not follow a request it had created | A028 |
| 13 | Training did not separate internal and external | A019 |
| 14 | No register of official documents and effective dates | A021, A026 |
| 15 | Many states and choices stayed in English in Japanese and Malay | A056, A057 |
| 16 | The login page said "AI extracts and recommends" and a log said "AI draft", although both are rules | A046 |

Not read: the body of the Notion page "Product Bible Ver 1.0" was not fetched again in this work. Its 40 capability IDs were taken from the coverage matrices already in this repository.
