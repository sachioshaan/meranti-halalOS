# 02 Issue and implementation register, A001 to A071

Every item was inspected or reproduced on Ver 2.5 first. "Worked" means no defect was found and the function was tested again. Code: `public/client-ready/v26.js` unless noted. Test names in capitals without numbers are groups of `tests/v26.e2e.mjs`; J1 to J6 and Sync are in `tests/journeys.e2e.mjs`; the others are IDs in the existing suites.

| Disposition | Items |
|---|---|
| IMPLEMENTED & TESTED | 28 |
| VERIFIED EXISTING | 37 |
| PARTIAL | 6 |
| BLOCKED | 0 |
| NOT APPLICABLE | 0 |

| ID | Priority | Found on Ver 2.5 | Change in Ver 2.6 | Tests | Disposition | Remaining |
|---|---|---|---|---|---|---|
| A001 | P0 | Facility was free text; a draft could be the base of a renewal | Facility list, required marks, base limited to filed or imported records | NINE, AMEND, J6 | IMPLEMENTED & TESTED | Field content per scheme needs an expert |
| A002 | P0 | No renewal period, unknown expiry passed | Calendar-month calculation, period shown, unknown stays open | RENEW | IMPLEMENTED & TESTED | Reading of 22(1) to (3) needs an expert |
| A003 | P0 | Expired certificate renewed silently | Person records a reason or switches to a new application; history kept | RENEW | IMPLEMENTED & TESTED | Same |
| A004 | P0 | No comparison by category | Compares product, menu, facility, scheme, applicant, supplier evidence | AMEND, J5 | IMPLEMENTED & TESTED | Suggestion only |
| A005 | P0 | Unknown and expired looked like missing or satisfied | Item states, not-applicable areas, exact links | READY, NINE, APP-01 to 03 | IMPLEMENTED & TESTED | - |
| A006 | P0 | Unknown expiry accepted | Must be recorded, or "no expiry stated" confirmed per document version | READY, F-APP-05 | IMPLEMENTED & TESTED | - |
| A007 | P0 | Persona role and unknown decisions accepted | Active membership, decision list, version check, optional no self-approval | APPROVE, F-APP-04 | IMPLEMENTED & TESTED | Browser only |
| A008 | P1 | Saving without a change added a version | No change, no version, no event | DIRTY, F-APP-02 | IMPLEMENTED & TESTED | Not tamper-proof |
| A009 | P0 | Worked | None | BCP-008 to 016, J1 | VERIFIED EXISTING | Simulated form |
| A010 | P1 | New checks needed a target | Links open the renewal check and return | RENEW, AT-03, APP-02 | IMPLEMENTED & TESTED | - |
| A011 | P1 | Worked | None | AT-11, AT-12, TASK-07 | VERIFIED EXISTING | - |
| A012 | P0 | Every member saw every facility | Facility assignment, list, detail, change, task and export limits | SCOPE, AT-08 | IMPLEMENTED & TESTED | Policy D2 is PROPOSED |
| A013 | P0 | Persona and membership role could differ | Every member action refused when they differ | ROLES, APPROVE | IMPLEMENTED & TESTED | Browser only |
| A014 | P0 | Expired or unknown evidence could look usable | States unknown and expired shown; renewal state separate | READY, CERT-01 to 04, J3 | IMPLEMENTED & TESTED | No live register |
| A015 | P0 | Worked | None | J2, AT-23, HDI-007 to 009 | VERIFIED EXISTING | - |
| A016 | P0 | BOM lines without ID or correction | Stable IDs, replace and remove with reason, history, only affected applications | BOM, J3, J4 | IMPLEMENTED & TESTED | - |
| A017 | P1 | Worked | None | CAPA, F-OS-02 | VERIFIED EXISTING | - |
| A018 | P0 | Verified CAPA could be changed | Change removes the verification; closed CAPA cannot be reassigned | CAPA, CAPA-01, CAPA-02 | IMPLEMENTED & TESTED | - |
| A019 | P1 | No internal or external type; expiry ignored | Type, provider, date, expiry, evidence | TRAIN, F-OS-05 | IMPLEMENTED & TESTED | Eligible trainers need an expert |
| A020 | P1 | Worked | None | DATA-01, DATA-02, F-OS-03 | VERIFIED EXISTING | Committee content needs an expert |
| A021 | P0 | No source or applicability on the checklist | Company size, matching system and source; answers kept | REFS, DATA-01 | PARTIAL | Each checklist question still needs expert review |
| A022 | P0 | BOM change had no trace on filed applications | Open applications return to preparation; filed ones get a note | BOM, F-APP-05, J4 | IMPLEMENTED & TESTED | - |
| A023 | P1 | Worked | None | J3, HDI-006, CN-03 | VERIFIED EXISTING | No lot ledger in Ver 2.6 |
| A024 | P0 | Worked | None | AT-09, SEC-04, HDI-018 | VERIFIED EXISTING | Not tamper-proof |
| A025 | P1 | Export ignored a facility limit | Export follows company and facility | SCOPE, AT-09, AT-12 | IMPLEMENTED & TESTED | - |
| A026 | P0 | References without dates | Official document register with dates and state today | REFS | IMPLEMENTED & TESTED | Applicability needs an expert |
| A027 | P0 | Worked | None | INV-01, INV-02, J6 | VERIFIED EXISTING | Simulated invitation |
| A028 | P0 | Procurement could not follow own requests | Narrow progress view, off until the company allows it | PROC, CR-A01-1 | IMPLEMENTED & TESTED | Policy D3 is PROPOSED |
| A029 | P0 | Worked | None | CN-01, J1, J6 | VERIFIED EXISTING | - |
| A030 | P0 | Worked | None | J3, AUTH-05 | VERIFIED EXISTING | No real notice |
| A031 | P0 | Worked | None | J4 | VERIFIED EXISTING | - |
| A032 | P0 | Worked | None | J4, AUTH-01 | VERIFIED EXISTING | - |
| A033 | P0 | Worked | None | J4, FIX-REN-04 | VERIFIED EXISTING | - |
| A034 | P0 | Worked | None | J1, J3, AUTH-05, ROLES | VERIFIED EXISTING | Browser only |
| A035 | P1 | Worked | None | CON-UX01, CR-A02-1 | VERIFIED EXISTING | - |
| A036 | P1 | Worked | None | IA-03, J6 | VERIFIED EXISTING | Brand contracts come in Ver 2.7 |
| A037 | P0 | Worked | None | AS-01a to d, RET-001 to 007 | VERIFIED EXISTING | - |
| A038 | P0 | Worked | None | REN-001 to 007, J1 | VERIFIED EXISTING | - |
| A039 | P0 | Worked | None | APP-001 to 006, J2 | VERIFIED EXISTING | - |
| A040 | P0 | Worked | None | SYN-001 to 007, Sync | VERIFIED EXISTING | Simulated systems |
| A041 | P0 | Worked | None | HDI-001 to 016, test:hdi-parsers | VERIFIED EXISTING | No OCR |
| A042 | P0 | Worked | None | AT-02, HDI-UX01 to 03 | VERIFIED EXISTING | - |
| A043 | P0 | Worked | None | BCP-001 to 022, test:extension | VERIFIED EXISTING | Local mock form only |
| A044 | P1 | Worked | None | AS-02, HDI-015, FIX-UX-02 | VERIFIED EXISTING | - |
| A045 | P1 | Worked, two entries are labelled | None | REG-006, FIX-UX-01 | VERIFIED EXISTING | One name for both needs a brand decision |
| A046 | P0 | Login and one log said "AI" | Wording now says rules | AI-04, FIX-SYN-01, gate | IMPLEMENTED & TESTED | - |
| A047 | P0 | Worked | None | J2 | VERIFIED EXISTING | - |
| A048 | P0 | One scheme at registration and per facility | None | ONB-05, NINE | PARTIAL | Several schemes per facility come in Ver 2.7 |
| A049 | P0 | Worked | None | ONB-06, J2 | VERIFIED EXISTING | - |
| A050 | P0 | Worked | None | ACT-01, ACT-02, HDI-X01, AT-23 | VERIFIED EXISTING | - |
| A051 | P0 | Worked | None | MIGRATE, CR-A03-1 | VERIFIED EXISTING | - |
| A052 | P0 | Worked, no test of all identities | Test added | ROLES, IA-05 | VERIFIED EXISTING | - |
| A053 | P1 | Not linked from the product | Documented as reference | test:onboarding | VERIFIED EXISTING | Keep or remove: CEO |
| A054 | P1 | Worked | None | test:modern-light, test:modern-light-v2 | VERIFIED EXISTING | - |
| A055 | P1 | Worked | None | WORDS, FIX-UX-03 | VERIFIED EXISTING | - |
| A056 | P1 | Many English states and choices | Japanese for generic words; names, codes and official titles kept | WORDS | IMPLEMENTED & TESTED | - |
| A057 | P1 | Same | Malay draft | WORDS, CR-A07-1 | PARTIAL | Native speaker has not reviewed |
| A058 | P1 | Worked, new screens added | Checked at four widths | SIZE1440, 768, 390, 360, AT-16 | IMPLEMENTED & TESTED | No real device |
| A059 | P1 | Unsaved text could be lost; failed save silent | Warning with save, discard or stay; storage message | DIRTY, MIGRATE | IMPLEMENTED & TESTED | - |
| A060 | P1 | Worked | None | IA-01 to 10, REG-01 | VERIFIED EXISTING | - |
| A061 | P2 | Logo from the brand guideline | None | PM-207 | PARTIAL | Final brand sign-off pending |
| A062 | P0 | See A007, A013 | 67 direct calls refused without a change | ROLES, SEC-01 to 06 | IMPLEMENTED & TESTED | Browser only |
| A063 | P0 | Storage failure silent | Reported; migration repeatable | MIGRATE, HDI-X01, AT-23 | IMPLEMENTED & TESTED | - |
| A064 | P0 | Unknown decision accepted | Refused; stale version refused | APPROVE, DOM-01, F-APP-05 | IMPLEMENTED & TESTED | - |
| A065 | P0 | CI and ruleset in place | New suite added to CI | Ruleset "Protect main" active | VERIFIED EXISTING | New suite runs inside the required jobs |
| A066 | P0 | Worked | None | Gate tests, last two | VERIFIED EXISTING | Older deployment links: see 08 |
| A067 | P1 | Inventory exists | Regenerated | `npm run audit:overrides` | VERIFIED EXISTING | Overrides grew from 80 to 102 names |
| A068 | P1 | `unsafe-inline` needed by old pages | None; policy unchanged | MIGRATE, HDI-014, SEC-02 | PARTIAL | Handler migration, see 08 |
| A069 | P0 | - | Full run on the final code | 09 | IMPLEMENTED & TESTED | - |
| A070 | P0 | - | 1995 permission decisions, nine schemes, 15 identities | ROLES, NINE, J1 to J6 | IMPLEMENTED & TESTED | Limits in 03 |
| A071 | P0 | - | Script and measures in 11 | - | PARTIAL | No person has tested it |

## Defects found while testing the candidate

| Found | Correction |
|---|---|
| The facility field stayed free text in one state of the application | Replaced by the facility list |
| Two Malay words were missing | Added |
| An older renewal without a linked application could not record its expiry | The date can be recorded on the renewal |
| Circular 2/2026 was described wrongly | Now "Halal Certification Agreement (HCA)", as printed |
