# v0.10.0 acceptance results

Commit 81a7dc3+uncommitted · 2026-12-28T07:43:13.042Z · Chromium (Playwright) · Node v22.24.0 · linux

**82 / 82 PASS**

| ID | Scenario | Result | Actual |
|---|---|---|---|
| ONB-01 | First-time visitor sees onboarding before the Dashboard | PASS | EN BM 日本語 INTERACTIVE DEMO · FICTIONAL DATA Welcome to your  |
| ONB-08 | Mandatory validation gives actionable errors (what / why / next) | PASS | Please enter your name. Why: Your name is shown on approvals and the audit trail. Next: Type at least 2 characters, then press Continue. / Enter a valid email f |
| ONB-05a | Choosing a scheme shows its applicability summary, marked VALIDATION REQUIRED | PASS | Scheme: SC07 · Slaughterhouses — Slaughterhouses and abattoirs Applicability summary is a proposal: VALIDATION REQUIRED by a qualified halal executive against t |
| ONB-04 | Repeated Save does not create duplicate records | PASS | {"c0":{"orgs":1,"users":1,"mem":17,"fac":1,"tasks":1,"docs":1},"c1":{"orgs":1,"users":1,"mem":17,"fac":1,"tasks":1,"docs":1}} |
| ONB-03 | Save & exit resumes the same step and organization | PASS | {"at4":{"step":4,"org":"ORG-A6DE04A98C85"},"afterReload":{"step":4,"org":"ORG-A6DE04A98C85","active":false},"resumed":{"step":4,"org":"ORG-A6DE04A98C85","active |
| ONB-07 | Optional missing documents do not block workspace access | PASS | {"user":"USR-E3BD261F1B33","org":"ORG-A6DE04A98C85","prio":true,"act":{"w":"Setup Ready","m":"Not Started","b":"First Action Available"}} |
| ONB-02 | Existing activated user reaches the Dashboard | PASS | {"user":"USR-E3BD261F1B33","prio":true} |
| ONB-ERR | No uncaught JavaScript errors in onboarding | PASS |  |
| ONB-05 | All 9 scheme choices persist on the organization and facility and are shown after activation | PASS | ["PR:PR/PR","PM:PM/PM","SC03:SC03/SC03","SC04:SC04/SC04","SC05:SC05/SC05","SC06:SC06/SC06","SC07:SC07/SC07","OEM:OEM/OEM","SC09:SC09/SC09"] / Getting started Wo |
| ONB-05-ERR | No uncaught JavaScript errors across nine registrations | PASS |  |
| ACT-01 | Activation is three separate dimensions; Setup Ready is not First Value | PASS | {"existing":["Setup Ready","Not Started","First Action Available"],"new":["Setup Ready","Not Started","First Action Available"],"connect":["Setup Ready","Not St |
| ONB-06 | All 3 onboarding paths reach First Value with a recorded outcome (actor, org, time, source task) | PASS | {"existing":{"b":"First Value Achieved","what":"Renewal request recorded for expired certificate HC-DEMO-EXP-001","prep":0,"audit":1,"again":1},"new":{"b":"Firs |
| ACT-02 | Connect path requires evidence review before the response; nothing is shared | PASS | Evidence reviewed and response prepared (nothing shared) |
| ACT-ERR | No uncaught JavaScript errors in activation paths | PASS | {"existing":0,"new":0,"connect":0} |
| DOC-01 | Six sample company documents can be registered individually or in bulk | PASS | {"one":1,"total":6,"max":6} |
| DOC-02 | Duplicated documents and duplicated rows are detected | PASS | {"u1":7,"u2":7,"err":"cert-a-copy.txt: Duplicate of cert-a.txt — not staged again.","dupRows":["","Duplicate of staged row ROW-6"]} |
| DOC-03 | Unknown classification cannot silently become a certificate | PASS | {"d3":{"cls":"unknown","row":false,"err":"Choose the document type first. Unknown documents stay in “classification required”."},"d3b":{"status":"Needs review", |
| DOC-11 | PDF intake shows the exact Mode C message; extraction method is from the enumeration | PASS | Document received as a demo candidate. Automated extraction unavailable. Manual review required. / none |
| DOC-05 | Invalid calendar dates are rejected | PASS | {"issues":["Date must be a real calendar date (YYYY-MM-DD)"],"date":"invalid"} |
| DOC-06 | Reviewer corrections invalidate stale verification | PASS | {"s1":"Verified for import","s2":"Needs review","by":null,"sig":""} |
| DOC-10 | XLSX import uses the PR #1 parser: deflated workbook read, Excel serial dates converted, formulas never evaluated; macro, corrupt and fake files refused | PASS | {"xrows":[["Ingredient","XLSX Palm Oil (fictional)",""],["Certificate","XLSX Coconut Certificate (fictional)","2027-12-31"],["Ingredient","",""]],"mac":"Extract |
| SEC-02 | Unsupported and malformed uploads fail safely with an explanation | PASS | [{"f":"x.exe","refused":true,"err":"x.exe: Unsupported file type: .exe (PDF, PNG, JPG, TXT, CSV,"},{"f":"fake.pdf","refused":true,"err":"fake.pdf: Not a valid P |
| DOC-07 | Review shows information origin and editing controls in sections A–E | PASS | {"secs":["A","B","C","D","E"],"origin":true,"edit":42,"actions":true} |
| DOC-08 | Import candidates do not become approved evidence automatically | PASS | {"published":0,"docs":0,"evidence":0} |
| DOC-12 | Defer and reject keep the row out of the record without approving it | PASS | ["Deferred","Excluded"] |
| DOC-ERR | No uncaught JavaScript errors in intake | PASS |  |
| DOC-09 | CSV import remains functional | PASS | ["Needs review:CSV Sugar","Needs review:CSV Cert"] |
| DOC-04 | Expired certificates are identified | PASS | {"s":"expired","row":false} |
| CERT-01 | Certificate table separates Document / Stated expiry / Date status / Evidence review / Issuer/scope / Next action and never says "Valid" | PASS | ["Document","Stated expiry","Date status","Evidence review","Issuer / scope","Next action"] [["expired","Not Assessed","Verification required"]] |
| CERT-02 | “Expiring soon” window is configurable (30/60/90), audited, and every count uses it | PASS | {"out":[[30,"within","within"],[60,"soon","within"],[90,"soon","soon"]],"audit":4} |
| CERT-03 | Certificate detail shows date, evidence and issuer/scope separately, next action and history, with the not-authenticity disclaimer | PASS | Certificate detail Supplier halal certificate · Coconut Cream (fictional) Certificate number HC-DEMO-EXP-001 Issuer Not captured — verification required Supplie |
| CERT-04 | An expired date caps evidence at Insufficient Evidence even when every dimension is verified; a mismatch is recorded; history keeps both reviews | PASS | {"a":"Insufficient Evidence","b":"Insufficient Evidence","scope":"Mismatch found","hist":2} |
| CERT-05 | Only HE/QA of the buyer can record a certificate review | PASS | {"sup":true,"can":false} |
| CERT-06 | An expired linked certificate offers “Request renewal” that opens the request form with the certificate pre-selected | PASS | {"label":"Replacement required — request renewal","tab":"request","sel":"SP-101","notice":true} |
| CERT-ERR | No uncaught JavaScript errors in certificate paths | PASS |  |
| AUTH-01 | Buyer A data is not visible to Buyer B (requests, certificates, work items) | PASS | {"seen":false,"certs":0,"work":false} |
| AUTH-02 | Supplier cannot view Buyer-private BOM/SKU (dashboard, certificates, request, setup, assistant) | PASS | {"leak":[],"can":false,"guide":"Product impact is private to each buyer and is not shown to suppliers."} |
| AUTH-03 | Unauthorized user (QA) cannot publish | PASS | {"status":"Verified for import","can":false} |
| AUTH-04 | Organization switching cannot bypass membership | PASS | {"work":0,"certs":0,"create":false,"review":false,"dash":true} |
| AUTH-05 | Revoked Grant blocks new Delivery and is explained as a blocker | PASS | {"del":0,"status":"Grant Revoked","blockers":["Permission revoked"]} |
| CN-01 | Connect workflow follows the required approval sequence (no early delivery/closure; QA before HE) | PASS | {"early":"Requested","seq":["REQUEST_CREATED","DENIED","SUPPLIER_RESPONDED","SYNTHETIC_EXTRACTION","SOURCE_QA_APPROVED","GRANT_APPROVED","DELIVERED","MAPPING_VA |
| CN-04 | Closed request projects as Completed with every step done, section tabs, related records and audit-based activity | PASS | {"cat":"Completed","done":8,"tabs":["Overview","Impact","Review"],"act":10,"txt":""} |
| CN-02 | BOM revision reopens dependent review | PASS | {"status":"Mapping Review Required","sku":"SKU-A01","dels":true,"revs":true} |
| CN-03 | Existing evidence and decision history are retained | PASS | {"status":"Mapping Review Required","sku":"SKU-A01","dels":true,"revs":true} |
| INV-01 | Supplier invites a buyer; only the buyer HE/Procurement can accept; acceptance creates a relationship but no grant | PASS | {"id":true,"dup":true,"qaDenied":true,"accepted":"Accepted","rel":true,"grants":true,"audit":["RELATIONSHIP_ACCEPTED","RELATIONSHIP_INVITED"]} |
| INV-02 | Revoking a relationship blocks new deliveries and keeps history | PASS | {"del":0,"blockers":["Recipient not authorized (business relationship inactive)"],"hist":1} |
| AUTH-ERR | No uncaught JavaScript errors in authorization and Connect paths | PASS |  |
| DOM-01 | Stale approval and duplicate publish are denied; one authoritative record | PASS | {"stale":"Needs review","published":"Published","n1":1,"n2":1,"dupAudit":true} |
| DOM-02 | Existing stored data loads unchanged after reload (additive fields only, no destructive migration) | PASS | {"req":0,"docs":0,"ing":5} → {"req":0,"docs":0,"ing":5} |
| AI-05 | AI project conversations persist across reload and stay inside their organization | PASS | true |
| DOM-ERR | No uncaught JavaScript errors in integrity paths | PASS |  |
| TASK-01 | Task is generated from a source record (expired certificate → work item linked to the document) | PASS | ["CERT:DOC:DOC-00374F172FD1","FIRST:TASK-2C7E0E0E5244"] |
| TASK-02 | Duplicate imports do not create duplicate Tasks | PASS | {"a":3,"b":3,"unique":true} |
| TASK-05 | Dashboard priority links to the correct workflow | PASS | {"top":{"id":"CERT:DOC:DOC-00374F172FD1","kind":"cert"},"opened":{"tab":"certificates","sel":"DOC:DOC-00374F172FD1","scrolled":false}} |
| TASK-03 | Completing a Task updates the authoritative record (document) and the work item | PASS | {"doc":"Renewal requested (fictional) — awaiting new certificate","outcome":true,"item":"done","ev":"Review Required"} |
| TASK-04 | Task completion does not imply halal approval | PASS | {"doc":"Renewal requested (fictional) — awaiting new certificate","outcome":true,"item":"done","ev":"Review Required"} |
| TASK-06 | Ranking is deterministic: critical blocker → overdue → high → due-dated → other | PASS | {"r1":"badec","r2":"badec"} |
| TASK-07 | Dashboard KPI equals the filtered list it opens; certificate and SKU counts are separate; alerts come from data | PASS | {"k":{"apps":5,"openReq":0,"capa":3,"certAttention":1,"affectedSku":3,"expired":1,"soon":0},"kpiTxt":["Active applications 5","Open requests 0","Open CAPA 3","C |
| TASK-ERR | No uncaught JavaScript errors in task paths | PASS |  |
| CAPA-01 | CAPA has 7 steps with severity, assignee and due date; invalid dates rejected; history kept | PASS | {"steps":7,"badDate":true,"due":"2027-01-15","sev":"Major","who":"farah","hist":1} |
| CAPA-02 | CAPA cannot be closed before QA verification | PASS | Impact Review |
| CAPA-ERR | No uncaught JavaScript errors in CAPA | PASS |  |
| AI-01 | Guidance only uses the acting organization’s records | PASS | {"leak":[],"skuLeak":false} |
| AI-02 | Multiple conversations remain separated by project | PASS | {"inOther":false,"inFirst":true} |
| AI-03 | In-page guidance explains the blocker and the next action, labelled simulated | PASS | Answer: Supplier review pending  Why: Supplier QA must review and approve the evidence.  Supporting record: REQ-1  Escalation: A person with the right role must |
| AI-04 | Assistant never claims official certification approval | PASS | {"claims":false,"esc":true,"n":18} |
| AI-ERR | No uncaught JavaScript errors in assistant paths | PASS |  |
| UX-01 | Core paths work at 360/390/768/1024/1280/1440 px without page overflow; mobile menu collapses, opens and closes after navigation | PASS | [{"w":360,"over":{"home":0,"certificates":0,"request":0,"auditboard":0,"setup":0},"menuHidden":true,"menuOpen":true,"closedAfterNav":true,"errs":0},{"w":390,"ov |
| REG-01 | All existing Halal OS screens remain navigable from the menu (Buyer HE) | PASS | {"home":true,"work":true,"inbox":true,"apps":true,"schemes":true,"records":true,"certificates":true,"renewals":true,"ihcs":true,"auditboard":true,"training":tru |
| UX-02 | English, Bahasa Melayu (draft) and Japanese navigation remain functional | PASS | {"en":{"lang":"en","nav":"Home/Halal Operations/MERANTI Connect","ok":true},"ms":{"lang":"ms","nav":"Utama/Operasi Halal/MERANTI Connect","ok":true},"ja":{"lang |
| I18N-02 | Switching language keeps entered form values | PASS | SP-102 |
| I18N-01 | Bahasa Melayu coverage auditor runs and reports untranslated strings (Malay is a draft, not verified) | PASS | dictionary 1300 entries; 1 strings fall back to English on core screens (see v010-i18n-ms-missing.json) |
| UX-04 | Dialogs take focus, keep Tab inside and close with Escape | PASS | {"inModal":true,"closed":true} |
| UX-03 | axe-core WCAG 2.2 A/AA: no serious or critical findings on the new v0.10.0 screens | PASS | 0 violations on 8 screens |
| REG-03 | No uncaught JavaScript errors in core user journeys (whole v0.10.0 suite) | PASS |  |
| SCN-A | Scenario A — New SME: register → purpose → sample data → first task shown → first task completed, using visible buttons | PASS | {"prio":"Today's priority\nReview 2 imported record(s)\nPriority\nMedium\nDue\nNot set\nOwner\nQ","b":"First Value Achieved","outcome":"Scheme and scope confirm |
| SCN-B | Scenario B — Expired certificate: alert → filtered list → affected SKU → renewal request with context → new evidence → review → record updated | PASS | {"list":{"f":"expired","rows":["SP-101"]},"status":"Closed","date":"within","ev":"Evidence Verified for Internal Use","errs":0} |
| SCN-C | Scenario C — Supplier QA sees the request, reviews the certificate, grants permission and can read recipient, item, version and scope | PASS | Request detail · Approved for Next Step REQ-1 · Halal Certificate · Vanilla Flavouring Overview Evidence Permission Delivery Waiting for Distributor Operations  |
| SCN-D | Scenario D — Distributor: no grant → delivery refused and logged; with grant → delivered within scope; history visible | PASS | {"noGrant":{"d":0,"denied":true},"ok":{"d":1,"hist":["REQUEST_CREATED","SUPPLIER_RESPONDED","SOURCE_QA_APPROVED","DENIED","GRANT_APPROVED","DELIVERED"]}} |
| SCN-E | Scenario E — Buyer receives, maps, assesses; QA verifies; HE closes internally; history shows the order | PASS | {"status":"Closed","order":true,"evs":["REQUEST_CREATED","SUPPLIER_RESPONDED","SOURCE_QA_APPROVED","GRANT_APPROVED","DELIVERED","MAPPING_VALIDATED","BUYER_RECEI |
| SCN-F | Scenario F — the Connect flow and every menu screen operate in English, Bahasa Melayu and Japanese | PASS | {"en":{"status":"Closed","lang":"en","errs":0},"ms":{"status":"Closed","lang":"ms","errs":0},"ja":{"status":"Closed","lang":"ja","errs":0}} |
| SCN-G | Scenario G — required field, invalid date, duplicate, expired certificate, permission denied, revoked grant, invalid file, back navigation and interrupted onboarding are all explained and recoverable without data loss | PASS | {"required":true,"back":true,"interrupted":true,"invalidFile":true,"invalidDate":true,"duplicate":true,"expired":true,"denied":true,"revoked":true} |
