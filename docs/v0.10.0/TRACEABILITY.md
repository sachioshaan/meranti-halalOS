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

Acceptance run: commit 1f48adc · 2026-12-07T09:49:20.101Z · **82 / 82 PASS**

| Test ID | MER | Scenario | Result |
|---|---|---|---|
| ONB-01 | MER-011 | First-time visitor sees onboarding before the Dashboard | PASS |
| ONB-08 | MER-011 | Mandatory validation gives actionable errors (what / why / next) | PASS |
| ONB-05a | MER-012 | Choosing a scheme shows its applicability summary, marked VALIDATION REQUIRED | PASS |
| ONB-04 | MER-011 | Repeated Save does not create duplicate records | PASS |
| ONB-03 | MER-011 | Save & exit resumes the same step and organization | PASS |
| ONB-07 | MER-011 | Optional missing documents do not block workspace access | PASS |
| ONB-02 | MER-011 | Existing activated user reaches the Dashboard | PASS |
| ONB-ERR | MER-011 | No uncaught JavaScript errors in onboarding | PASS |
| ONB-05 | MER-012 | All 9 scheme choices persist on the organization and facility and are shown after activation | PASS |
| ONB-05-ERR | MER-012 | No uncaught JavaScript errors across nine registrations | PASS |
| ACT-01 | MER-003 | Activation is three separate dimensions; Setup Ready is not First Value | PASS |
| ONB-06 | MER-011 | All 3 onboarding paths reach First Value with a recorded outcome (actor, org, time, source task) | PASS |
| ACT-02 | MER-003 | Connect path requires evidence review before the response; nothing is shared | PASS |
| ACT-ERR | MER-003 | No uncaught JavaScript errors in activation paths | PASS |
| DOC-01 | MER-014/015 | Six sample company documents can be registered individually or in bulk | PASS |
| DOC-02 | MER-014/015 | Duplicated documents and duplicated rows are detected | PASS |
| DOC-03 | MER-014/015 | Unknown classification cannot silently become a certificate | PASS |
| DOC-11 | MER-014/015 | PDF intake shows the exact Mode C message; extraction method is from the enumeration | PASS |
| DOC-05 | MER-014/015 | Invalid calendar dates are rejected | PASS |
| DOC-06 | MER-015 | Reviewer corrections invalidate stale verification | PASS |
| DOC-10 | MER-014/015 | XLSX import uses the PR #1 parser: deflated workbook read, Excel serial dates converted, formulas never evaluated; macro, corrupt and fake files refused | PASS |
| SEC-02 | MER-014 | Unsupported and malformed uploads fail safely with an explanation | PASS |
| DOC-07 | MER-015 | Review shows information origin and editing controls in sections A–E | PASS |
| DOC-08 | MER-015 | Import candidates do not become approved evidence automatically | PASS |
| DOC-12 | MER-015 | Defer and reject keep the row out of the record without approving it | PASS |
| DOC-ERR | MER-014/015 | No uncaught JavaScript errors in intake | PASS |
| DOC-09 | MER-014/015 | CSV import remains functional | PASS |
| DOC-04 | MER-014/015 | Expired certificates are identified | PASS |
| CERT-01 | MER-005 | Certificate table separates Document / Stated expiry / Date status / Evidence review / Issuer/scope / Next action and never says "Valid" | PASS |
| CERT-02 | MER-005 | “Expiring soon” window is configurable (30/60/90), audited, and every count uses it | PASS |
| CERT-03 | MER-005 | Certificate detail shows date, evidence and issuer/scope separately, next action and history, with the not-authenticity disclaimer | PASS |
| CERT-04 | MER-005 | An expired date caps evidence at Insufficient Evidence even when every dimension is verified; a mismatch is recorded; history keeps both reviews | PASS |
| CERT-05 | MER-005 | Only HE/QA of the buyer can record a certificate review | PASS |
| CERT-06 | MER-005 | An expired linked certificate offers “Request renewal” that opens the request form with the certificate pre-selected | PASS |
| CERT-ERR | MER-005 | No uncaught JavaScript errors in certificate paths | PASS |
| AUTH-01 | MER-004 | Buyer A data is not visible to Buyer B (requests, certificates, work items) | PASS |
| AUTH-02 | MER-004 | Supplier cannot view Buyer-private BOM/SKU (dashboard, certificates, request, setup, assistant) | PASS |
| AUTH-03 | MER-004 | Unauthorized user (QA) cannot publish | PASS |
| AUTH-04 | MER-004 | Organization switching cannot bypass membership | PASS |
| AUTH-05 | MER-004 | Revoked Grant blocks new Delivery and is explained as a blocker | PASS |
| CN-01 | MER-008 | Connect workflow follows the required approval sequence (no early delivery/closure; QA before HE) | PASS |
| CN-04 | MER-008 | Closed request projects as Completed with every step done, section tabs, related records and audit-based activity | PASS |
| CN-02 | MER-008 | BOM revision reopens dependent review | PASS |
| CN-03 | MER-008 | Existing evidence and decision history are retained | PASS |
| INV-01 | MER-013 | Supplier invites a buyer; only the buyer HE/Procurement can accept; acceptance creates a relationship but no grant | PASS |
| INV-02 | MER-013 | Revoking a relationship blocks new deliveries and keeps history | PASS |
| AUTH-ERR | MER-004 | No uncaught JavaScript errors in authorization and Connect paths | PASS |
| DOM-01 | MER-004 | Stale approval and duplicate publish are denied; one authoritative record | PASS |
| DOM-02 | MER-004 | Existing stored data loads unchanged after reload (additive fields only, no destructive migration) | PASS |
| AI-05 | MER-018 | AI project conversations persist across reload and stay inside their organization | PASS |
| DOM-ERR | MER-004 | No uncaught JavaScript errors in integrity paths | PASS |
| TASK-01 | MER-006/007 | Task is generated from a source record (expired certificate → work item linked to the document) | PASS |
| TASK-02 | MER-006/007 | Duplicate imports do not create duplicate Tasks | PASS |
| TASK-05 | MER-007 | Dashboard priority links to the correct workflow | PASS |
| TASK-03 | MER-006/007 | Completing a Task updates the authoritative record (document) and the work item | PASS |
| TASK-04 | MER-006/007 | Task completion does not imply halal approval | PASS |
| TASK-06 | MER-006/007 | Ranking is deterministic: critical blocker → overdue → high → due-dated → other | PASS |
| TASK-07 | MER-007 | Dashboard KPI equals the filtered list it opens; certificate and SKU counts are separate; alerts come from data | PASS |
| TASK-ERR | MER-006/007 | No uncaught JavaScript errors in task paths | PASS |
| CAPA-01 | MER-016 | CAPA has 7 steps with severity, assignee and due date; invalid dates rejected; history kept | PASS |
| CAPA-02 | MER-016 | CAPA cannot be closed before QA verification | PASS |
| CAPA-ERR | MER-016 | No uncaught JavaScript errors in CAPA | PASS |
| AI-01 | MER-017/018 | Guidance only uses the acting organization’s records | PASS |
| AI-02 | MER-018 | Multiple conversations remain separated by project | PASS |
| AI-03 | MER-017/018 | In-page guidance explains the blocker and the next action, labelled simulated | PASS |
| AI-04 | MER-017/018 | Assistant never claims official certification approval | PASS |
| AI-ERR | MER-017/018 | No uncaught JavaScript errors in assistant paths | PASS |
| UX-01 | MER-020 | Core paths work at 360/390/768/1024/1280/1440 px without page overflow; mobile menu collapses, opens and closes after navigation | PASS |
| REG-01 | MER-019 | All existing Halal OS screens remain navigable from the menu (Buyer HE) | PASS |
| UX-02 | MER-009/019 | English, Bahasa Melayu (draft) and Japanese navigation remain functional | PASS |
| I18N-02 | MER-009 | Switching language keeps entered form values | PASS |
| I18N-01 | MER-009 | Bahasa Melayu coverage auditor runs and reports untranslated strings (Malay is a draft, not verified) | PASS |
| UX-04 | MER-020 | Dialogs take focus, keep Tab inside and close with Escape | PASS |
| UX-03 | MER-020 | axe-core WCAG 2.2 A/AA: no serious or critical findings on the new v0.10.0 screens | PASS |
| REG-03 | MER-010/019 | No uncaught JavaScript errors in core user journeys (whole v0.10.0 suite) | PASS |
| SCN-A | MER-010 (end-to-end) | Scenario A — New SME: register → purpose → sample data → first task shown → first task completed, using visible buttons | PASS |
| SCN-B | MER-010 (end-to-end) | Scenario B — Expired certificate: alert → filtered list → affected SKU → renewal request with context → new evidence → review → record updated | PASS |
| SCN-C | MER-010 (end-to-end) | Scenario C — Supplier QA sees the request, reviews the certificate, grants permission and can read recipient, item, version and scope | PASS |
| SCN-D | MER-010 (end-to-end) | Scenario D — Distributor: no grant → delivery refused and logged; with grant → delivered within scope; history visible | PASS |
| SCN-E | MER-010 (end-to-end) | Scenario E — Buyer receives, maps, assesses; QA verifies; HE closes internally; history shows the order | PASS |
| SCN-F | MER-009 | Scenario F — the Connect flow and every menu screen operate in English, Bahasa Melayu and Japanese | PASS |
| SCN-G | MER-010 (end-to-end) | Scenario G — required field, invalid date, duplicate, expired certificate, permission denied, revoked grant, invalid file, back navigation and interrupted onboarding are all explained and recoverable without data loss | PASS |

## Regression suite (`tests/demo.e2e.mjs`)

Regression run: commit 1f48adc · 2026-12-07T09:49:07.961Z · **95 / 95 PASS**

| Test ID | MER | Scenario | Result |
|---|---|---|---|
| A00 | MER-011 | First-time visitor sees the welcome/onboarding page before any dashboard | PASS |
| A05 | MER-011 | Invalid input is rejected with clear feedback (name, email, verification code) | PASS |
| F06a | MER-002/010 | Synthetic-only warning is shown before registration; no real password is requested | PASS |
| A01 | MER-011 | New registration creates a unique organization (not a seed slot) | PASS |
| A01b | MER-011 | All 9 scheme families are selectable and the choice is saved | PASS |
| A02 | MER-011 | Existing demo organizations remain unchanged after registering a buyer | PASS |
| A03 | MER-011 | Register → save & exit → reload → resume restores the same organization without duplication | PASS |
| A04 | MER-011 | Two organizations registered in one browser stay distinct and isolated | PASS |
| A02b | MER-011 | Registering a new Supplier leaves all existing suppliers and buyers unchanged | PASS |
| D04 | MER-004 | Forcing the acting company in the client does not bypass action authorization | PASS |
| A-ERR | MER-011 | No uncaught JavaScript errors in the registration journeys | PASS |
| B05 | MER-014 | Company documents are never staged as supplier/halal certificates | PASS |
| B03 | MER-014 | A document of unknown type stays “classification required” and cannot be staged as a certificate | PASS |
| B03b | MER-014 | Reviewer can edit the classification; the change is recorded with reviewer and time | PASS |
| F04 | MER-002/010 | Unsupported file type is rejected with a clear message | PASS |
| F03a | MER-002/010 | Malformed file (wrong magic bytes) fails safely | PASS |
| F03b | MER-002/010 | Oversized file fails safely | PASS |
| B04 | MER-014 | PDF processing status uses the exact Mode C message (r14, MER-014) | PASS |
| F01 | MER-002/010 | Malicious filenames are rendered as text | PASS |
| F02 | MER-002/010 | Script-like extracted content is treated as text | PASS |
| F07a | MER-002/010 | No external network request during file intake | PASS |
| F03c | MER-002/010 | Number of files per session is limited | PASS |
| F03d | MER-002/010 | Only a short text excerpt is persisted (no raw file content) | PASS |
| B01 | MER-014 | Valid CSV produces staged records only (master unchanged) | PASS |
| B02 | MER-014 | Malformed CSV is rejected safely with a message | PASS |
| B07 | MER-014 | Expired certificates are flagged in evidence review state | PASS |
| B08 | MER-014 | Invalid calendar dates are rejected | PASS |
| B09 | MER-014 | Unmapped supplier products remain unresolved | PASS |
| B06 | MER-014 | Duplicate records are detected | PASS |
| B-ERR | MER-014 | No uncaught JavaScript errors in import paths | PASS |
| C01 | MER-008 | Unreviewed records cannot be published | PASS |
| C02 | MER-008 | A correction invalidates the previous review | PASS |
| C05 | MER-008 | A stale approval is rejected at publish time | PASS |
| C03 | MER-008 | Unauthorized role (QA) cannot publish | PASS |
| D03 | MER-004 | A supplier identity cannot publish a buyer’s records even after forcing the buyer company in the client | PASS |
| C04 | MER-008 | Duplicate publication does not create duplicate master records | PASS |
| C06 | MER-008 | A failed publication does not corrupt dependent records | PASS |
| C08 | MER-008 | Dependent BOM relationships stay consistent (rollback of a referenced ingredient is refused) | PASS |
| C07 | MER-008 | Reversal preserves history (row, archived record and audit trail kept) | PASS |
| C-ERR | MER-008 | No uncaught JavaScript errors in publish paths | PASS |
| OS-01 | MER-019 | Halal OS + Connect navigation is preserved under the 0.10 information architecture | PASS |
| OS-02 | MER-019 | Legacy Halal OS and Connect views still render for the buyer HE | PASS |
| E07 | MER-003/008 | Request → Evidence → Grant → Delivery → Mapping → Impact → QA → HE stays governed; QA/HE cannot be bypassed | PASS |
| E06 | MER-003/008 | A change after approval reopens impact review and preserves the old assessment | PASS |
| E08 | MER-003/008 | Unrelated buyer workflows remain unchanged | PASS |
| D05 | MER-004 | A revoked relationship or grant cannot authorize a new delivery | PASS |
| CN-02 | regression | Grant is scoped to one recipient, item and version; no re-sharing right on a direct grant | PASS |
| D02 | MER-004 | Supplier cannot read buyer-private BOMs/SKUs in any reachable view | PASS |
| D01 | MER-004 | Buyer A’s private staging records are not visible to or editable by Buyer B | PASS |
| E-ERR | MER-003/008 | No uncaught JavaScript errors in Connect paths | PASS |
| E01 | MER-003/008 | existing onboarding reaches a meaningful first business action | PASS |
| E04 | MER-003/008 | Completing the first task does not imply compliance approval | PASS |
| E05 | MER-003/008 | Dashboard and onboarding read the same records | PASS |
| E01-ERR | MER-003/008 | No uncaught JavaScript errors in the existing journey | PASS |
| E02 | MER-003/008 | new onboarding reaches a meaningful first business action | PASS |
| E02-ERR | MER-003/008 | No uncaught JavaScript errors in the new journey | PASS |
| E03 | MER-003/008 | connect onboarding reaches a meaningful first business action | PASS |
| E03-ERR | MER-003/008 | No uncaught JavaScript errors in the connect journey | PASS |
| P1-01 | MER-018 | Eight simulated sources create staged records only; labelled “Simulated connection”; no external request | PASS |
| P1-02 | MER-018 | Conflicting values cannot be verified before correction | PASS |
| P1-03 | MER-018 | Bulk verification only touches eligible records | PASS |
| P1-04 | MER-018 | Verified candidates generate deterministic, non-duplicated tasks | PASS |
| P1-05 | MER-018 | Disconnect keeps verified records and review history; reconnect does not duplicate | PASS |
| P1-06 | MER-018 | Changing a source record’s state re-evaluates derived tasks | PASS |
| D01b | MER-004 | Buyer B sees none of Buyer A’s connected-source records | PASS |
| P1-07 | MER-018 | Agent Projects: five defaults, new chat, history; replies are labelled simulated and claim no authority | PASS |
| DATA-ERR | MER-018 | No uncaught JavaScript errors in data and agent paths | PASS |
| F06 | MER-002/010 | Public-demo warning appears before document intake | PASS |
| F05 | MER-002/010 | Reset removes all registered demo organizations and users and restores seed data | PASS |
| VER-01 | MER-010 | Build information keeps product version, onboarding module, commit and environment separate | PASS |
| F07 | MER-002/010 | No unapproved external data transfer occurs during synthetic workflows; third-party scripts cannot load | PASS |
| F-ERR | MER-002/010 | No uncaught JavaScript errors in reset/build paths | PASS |
| UX-01 | MER-020 | Buyer HE navigation is grouped by job and Demo tools are separated at the end | PASS |
| UX-02 | MER-020 | Role-based menus: supplier and distributor see no buyer-private menus; administrator sees only setup + demo tools | PASS |
| UX-03 | MER-020 | Task-first dashboard: priority (or "no action needed"), four work buckets, new request listed under Waiting for others, clickable KPIs; legacy overview removed (r14, MER-007) | PASS |
| UX-03b | MER-020 | The same request is the supplier's top priority with a Start task button | PASS |
| UX-04 | MER-020 | Certificate DATE status is computed from the stated expiry (r14 vocabulary; never "Valid"; evidence review is a separate dimension) | PASS |
| UX-05 | MER-020 | Documents & certificates view lists the buyer's certificates with a validity chip | PASS |
| UX-06 | MER-020 | Request detail shows responsible party, 7-step timeline and why it cannot proceed | PASS |
| UX-07 | MER-020 | An expired source document is explained as a blocker with a resolution | PASS |
| UX-08 | MER-020 | Bahasa Melayu switch translates navigation (draft), sets html lang and aria-pressed; Japanese still works | PASS |
| UX-09 | MER-020 | Accessibility basics: skip link, main landmark, aria-current, live region, no positive tabindex | PASS |
| UX-10 | MER-020 | Onboarding shows 3 user-facing stages and offers sample / import / empty start options | PASS |
| UX-11 | MER-020 | Mobile (390 px): dashboard renders without horizontal page overflow | PASS |
| UX-ERR | MER-020 | No uncaught JavaScript errors in UX paths | PASS |
| UX-12 | MER-020 | Audit & CAPA opens with a 7-step CAPA guide (r14, MER-016) (or an explained empty state); breadcrumb shows group / page | PASS |
| UX-13 | MER-020 | AI Assistant states what it can and cannot do, and suggested questions produce a (simulated) answer | PASS |
| UX-14 | MER-020 | Data onboarding shows the current step, staged/review/approved/published counts and the human-approval rule | PASS |
| UX-15 | MER-020 | Demo company/role switcher is collapsed into one line so the dashboard comes first | PASS |
| UX-16 | MER-020 | axe-core WCAG 2.2 A/AA: no serious or critical violations on 10 key screens | PASS |
| UX2-ERR | MER-020 | No uncaught JavaScript errors in UX2 paths | PASS |
| U01 | MER-004 | Calendar date validation | PASS |
| U02 | MER-004 | Document classifier (company, certificate, unknown, BOM, training) | PASS |
| U03 | MER-004 | Permission matrix (QA publish ✗, HE publish ✓, HE of other org ✗, operator business action ✗, supplier grant ✓, supplier private BOM ✗) | PASS |
| U04 | MER-004 | Collision-resistant identifiers | PASS |
