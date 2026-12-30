# 02 Issue register

States: VERIFIED EXISTING, IMPLEMENTED & TESTED, PARTIAL, BLOCKED. Evidence class: CONFIRMED (reproduced), TESTED, POTENTIAL RISK, VALIDATION REQUIRED. "Tested" always means an automated browser or domain test, never a user test or expert approval.

## FIX-01 to FIX-30

| ID | State | What the candidate does | Evidence | Remaining risk or decision |
|---|---|---|---|---|
| FIX-01 Assistant launch and return | IMPLEMENTED & TESTED | Opens from application list and detail, renewals, integrations and a new workspace. Return goes to the same record, tab and field. Double click and reload keep one workflow. | J1, J2, AT-01 | Roles unchanged. Wider Assistant roles: CEO decision |
| FIX-02 Review workspace | IMPLEMENTED & TESTED | List and detail, filters, search, source, unsaved-decision guard, resume, phone flow | AT-02, HDI-UX01 to 03, m1211 | A source position is shown only when the parser recorded one |
| FIX-03 Readiness focus | IMPLEMENTED & TESTED | Opens the exact certificate, field, or creation form | J1, J2, AT-03 | none |
| FIX-04 Evidence request | IMPLEMENTED & TESTED | Request prefilled from the application; an open request is reused; receipt is not acceptance | J1, J3, AT-04 | Procurement can create a request but cannot see it afterwards (existing policy): CEO decision |
| FIX-05 Renew | IMPLEMENTED & TESTED | Expiry recorded by a person, linked renewal draft, comparison, impact, re-review | J1 | Official renewal window not encoded |
| FIX-06 Apply | IMPLEMENTED & TESTED | First application from an empty company, no seed records, no Connect | J2 | none |
| FIX-07 Connect workflows | IMPLEMENTED & TESTED | Certificate renewal, change notice, return with reason, Connect only (direct and through a distributor) | J3, J4, J6 | Reminders are simulated |
| FIX-08 Ownership | IMPLEMENTED & TESTED for companies; PARTIAL for facilities | Company scope everywhere tested; ownerless facilities go to quarantine | AT-08, DATA-01 to 03 | Access rights per facility are not defined: CEO decision |
| FIX-09 Activity and CSV | IMPLEMENTED & TESTED | Rows of the active company only | AT-09 | none |
| FIX-10 Nine schemes | PARTIAL | All nine run start, edit, save, review and approval; official clauses listed per scheme | J6, 07 | Halal expert has not confirmed any scheme content |
| FIX-11 Priority | IMPLEMENTED & TESTED | One priority, not repeated | AT-11, DASH-01 | none |
| FIX-12 Dashboard numbers | IMPLEMENTED & TESTED | Every number equals its list, including zero | AT-12 (3 identities) | none |
| FIX-13 Renewal candidate | IMPLEMENTED & TESTED | Real application with Renew; supplier certificates listed separately | J1, AT-13 | none |
| FIX-14 Navigation | IMPLEMENTED & TESTED | Existing groups kept; standalone `/onboarding/` kept, still not linked | m309 IA checks | Removing `/onboarding/`: CEO decision |
| FIX-15 Roles | IMPLEMENTED & TESTED | 15 identities, allowed and refused actions | AT-15, AT-21, J1 to J6 | Not every action for every role has its own check |
| FIX-16 Mobile | IMPLEMENTED & TESTED | 1440, 768, 390, 360: no sideways scrolling, an application can be created and saved | AT-16, screenshots | Emulated sizes, no real device |
| FIX-17 Languages | PARTIAL | New texts in EN, JA, BM; switching changes no record | AT-17, CR-A07 | Native Malay review pending |
| FIX-18 Brand | VERIFIED EXISTING | Tanggam mark from the brand guideline unchanged | PM-207 | Final artwork and legal check pending |
| FIX-19 Mock connector | IMPLEMENTED & TESTED | Fill, re-read, version bound, stale package refused, no submission | J1, m1211, extension suite | Human walkthrough of the local extension not done |
| FIX-20 Task clarity | PARTIAL | Main flows start within 2 to 3 clicks from the dashboard | 04 | No user test |
| FIX-21 Direct authorization | IMPLEMENTED & TESTED | Guards inside the functions | AT-21, AT-08, m309, regression | Browser only, not server security |
| FIX-22 Stale approval | IMPLEMENTED & TESTED | A change removes the approval; the connector refuses it | J1 | none |
| FIX-23 Duplicates and rollback | IMPLEMENTED & TESTED | Injected failure leaves nothing; retry imports once | AT-23, m1211 | Browser storage is not a database |
| FIX-24 CI and protection | PARTIAL, admin blocker | CI extended | 11 | `main` is not protected; rulesets need GitHub Pro or a public repository |
| FIX-25 Overrides | PARTIAL | Repeatable inventory tool and extraction order | 06 | Overrides increased; no module extracted |
| FIX-26 CSP | PARTIAL | No new inline script block; policy unchanged | gate suite, 06 | `unsafe-inline` remains |
| FIX-27 Parsers | VERIFIED EXISTING | Negative files and limits | hdi-parsers, m1211 | none |
| FIX-28 Connector contract | VERIFIED EXISTING, extended in J1 | Version, mapping, retry | m1211, extension | none |
| FIX-29 Browsers | see 09 | Chromium local; Firefox, WebKit and Edge in CI | 09 | WebKit is not Safari on a device |
| FIX-30 Documents | IMPLEMENTED | This folder, release row marked candidate | CR-A08-1, EXP-REL | none |

## PM-230 to PM-242

| ID | FIX | State |
|---|---|---|
| PM-230 | baseline | Done |
| PM-231, 232, 234, 235 | 01, 03 to 07, 19 | Done |
| PM-233 | 02 | Done |
| PM-236 | 08, 09 | Done for companies; facility access rules need a decision |
| PM-237 | 10 | Partial: expert review pending |
| PM-238 | 11 to 18, 20, 29 | Done except native Malay review, user test and brand sign-off |
| PM-239 | 21 to 23 | Done |
| PM-240 | backend | Design delivered (08), nothing provisioned |
| PM-241 | 24 to 28, 30 | Partial: branch protection, CSP, extraction |
| PM-242 | playbook | Script delivered; user test not run |

## Earlier IDs

| IDs | Disposition |
|---|---|
| PM-200 to 202, 207, 208 | Kept; regression only |
| PM-203 | Closed by FIX-02 |
| PM-204 | Closed by J1 to J6 |
| PM-205, 206 | Closed for companies and identities; facility access open |
| PM-209, 210, 211 | Native Malay, expert review and real devices still open |
| PM-212 | Continued in 08 |
| HOP-001 to 020, QA-006 to 019 | See 03 |
| MER-ENG-001 to 012 | The list was not found in the repository. Not mapped, to avoid invented meanings |
| CR-D07 | Closed (Ver 2.2 and FIX-08) |
| CR-D08, D09 | Open (FIX-26, FIX-25) |
