# Test results — 2026-12-28T07:43:02.648Z

Commit: `81a7dc3+uncommitted` · Environment: Chromium (Playwright) · Node v22.24.0 · linux · Base URL: http://localhost:8095/

**95 / 95 passed**

| Test ID | Scenario | Expected | Actual | Result |
|---|---|---|---|---|
| A00 | First-time visitor sees the welcome/onboarding page before any dashboard | Welcome page, no signed-in user | EN BM 日本語 INTERACTIVE DEMO · FICTIONAL DATA Welcome to your halal workspace  Pre | PASS |
| A05 | Invalid input is rejected with clear feedback (name, email, verification code) | Each error blocks only its own step with a readable message | [{"step":0,"err":"Please enter your name."},{"step":0,"err":"Enter a valid email format."},{"step":1,"err":"Use the displayed demo code 246810."}] | PASS |
| F06a | Synthetic-only warning is shown before registration; no real password is requested | Warning visible on step 1 and no password field | warning=true noPassword=true | PASS |
| A01 | New registration creates a unique organization (not a seed slot) | New ORG-… id, buyer kind, user is its member | {"org":"ORG-6AAB2F1D8662","user":"USR-FBCE40B54944","scheme":"SC09","kind":"buyer","member":true,"seedIds":["BUY-A","BUY-B","SUP-A","DIST-A","OEM-A","BRAND-A"]} | PASS |
| A01b | All 9 scheme families are selectable and the choice is saved | 9 options; SC09 stored | 9 options, saved SC09 | PASS |
| A02 | Existing demo organizations remain unchanged after registering a buyer | BUY-A, BUY-B, SUP-A, DIST-A snapshots identical | {"before":"{\"org\":{\"id\":\"BUY-B\",\"name\":\"Harbor Foods\",\"type\":\"Food Manufacturer\",\"facilities\":1},\"rows\":[2,2,2,0,0,0,0],\"products\":[]}","after":"{\"org\":{\"id\":\"BUY-B\",\"name\":\"Harbor Foods\",\"type\":\"Food Manufacturer\",\"facilities\":1},\"rows\":[2,2,2,0,0,0,0],\"products\":[]}"} | PASS |
| A03 | Register → save & exit → reload → resume restores the same organization without duplication | Same org id, org count unchanged, user signed in as registrant | {"user":"USR-FBCE40B54944","org":"ORG-6AAB2F1D8662","orgs":8,"reg":"ORG-6AAB2F1D8662","act":"Setup Ready"} | PASS |
| A04 | Two organizations registered in one browser stay distinct and isolated | Distinct ids, no cross membership, first registration archived not deleted | {"kindB":"supplier","aMemberOfB":false,"bMemberOfA":false,"orgsDistinct":true,"archived":1,"aOrgStill":true} | PASS |
| A02b | Registering a new Supplier leaves all existing suppliers and buyers unchanged | Snapshots identical | — | PASS |
| D04 | Forcing the acting company in the client does not bypass action authorization | Request creation denied for a non-member identity | {"created":0,"denied":true} | PASS |
| A-ERR | No uncaught JavaScript errors in the registration journeys | none | — | PASS |
| B05 | Company documents are never staged as supplier/halal certificates | Company docs classified as company types; 0 certificate drafts | [["DEMO_SSM_Company_Profile.pdf","company_registration"],["DEMO_Business_Licence.pdf","business_license"],["DEMO_Halal_Certificate.pdf","halal_certificate"],["DEMO_Organization_Chart.pdf","org_chart"],["DEMO_Premises_List.pdf","facility"],["DEMO_Company_Profile.pdf","unknown"]] | PASS |
| B03 | A document of unknown type stays “classification required” and cannot be staged as a certificate | classification=unknown; staging refused with message | "unknown" | PASS |
| B03b | Reviewer can edit the classification; the change is recorded with reviewer and time | classification updated + history entry | [{"at":"2026-12-28T07:43:03.940Z","action":"classification changed","from":"unknown","to":"supplier_certificate"}] | PASS |
| F04 | Unsupported file type is rejected with a clear message | Rejected, not added | macro.docm: Unsupported file type: .docm (PDF, PNG, JPG, TXT, CSV, JSON, XLSX only). | PASS |
| F03a | Malformed file (wrong magic bytes) fails safely | Rejected as invalid PDF | fake.pdf: Not a valid PDF file. | PASS |
| F03b | Oversized file fails safely | Rejected over 5 MB | big.csv: File is larger than 5 MB. | PASS |
| B04 | PDF processing status uses the exact Mode C message (r14, MER-014) | Document received as a demo candidate. Automated extraction unavailable. Manual review required. | Document received as a demo candidate. Automated extraction unavailable. Manual review required. / Document received as a demo candidate. Automated extraction unavailable. Manual review required. | PASS |
| F01 | Malicious filenames are rendered as text | No handler executes; filename visible as text | {"a":false,"b":false,"shown":true} | PASS |
| F02 | Script-like extracted content is treated as text | No script executes | {"a":false,"b":false,"shown":true} | PASS |
| F07a | No external network request during file intake | 0 external requests | — | PASS |
| F03c | Number of files per session is limited | ≤ 10 user files | 10 files | PASS |
| F03d | Only a short text excerpt is persisted (no raw file content) | excerpt ≤ 600 chars | 71 | PASS |
| B01 | Valid CSV produces staged records only (master unchanged) | 5 staged rows; no new master ingredient | {"drafts":5,"err":""} | PASS |
| B02 | Malformed CSV is rejected safely with a message | No new rows; error shown | Invalid CSV: CSV quotes are incomplete. | PASS |
| B07 | Expired certificates are flagged in evidence review state | Old Cert → Expired | {"extraction":"Extracted","dataReview":"Unreviewed","evidence":"Expired","publish":"Not eligible"} | PASS |
| B08 | Invalid calendar dates are rejected | 2026-02-30 → date issue | ["Date must be a real calendar date (YYYY-MM-DD)"] | PASS |
| B09 | Unmapped supplier products remain unresolved | Orphan Salt → not mapped issue | ["Supplier Product not mapped"] | PASS |
| B06 | Duplicate records are detected | Second “Test Sugar” flagged as duplicate | ["Duplicate of staged row ROW-23","Possible duplicate ingredient; resolve manually"] | PASS |
| B-ERR | No uncaught JavaScript errors in import paths | none | — | PASS |
| C01 | Unreviewed records cannot be published | Publish denied; row not published | — | PASS |
| C02 | A correction invalidates the previous review | Status back to Needs review; data review “Corrected/Unreviewed” | {"status":"Needs review","reviewer":null,"st":{"extraction":"Extracted","dataReview":"Corrected","evidence":"Assessment required","publish":"Not eligible"}} | PASS |
| C05 | A stale approval is rejected at publish time | Publish refused; row returns to Needs review | Needs review | PASS |
| C03 | Unauthorized role (QA) cannot publish | Row stays Verified for import | — | PASS |
| D03 | A supplier identity cannot publish a buyer’s records even after forcing the buyer company in the client | Not published | Verified for import | PASS |
| C04 | Duplicate publication does not create duplicate master records | Exactly one document created | 0 → 1 | PASS |
| C06 | A failed publication does not corrupt dependent records | BOM row with unknown ingredient/application not published; BOM unchanged | {"bom":5,"status":"Needs review"} | PASS |
| C08 | Dependent BOM relationships stay consistent (rollback of a referenced ingredient is refused) | Ingredient stays Published | Published | PASS |
| C07 | Reversal preserves history (row, archived record and audit trail kept) | Row Rolled back, document Archived, audit has VERIFIED + ROLLED_BACK | {"row":"Rolled back","doc":"Archived","audit":["IMPORT_ROLLED_BACK","DENIED","IMPORT_PUBLISHED","IMPORT_ROW_VERIFIED","DENIED","IMPORT_ROW_VERIFIED","IMPORT_ROW_EDITED","IMPORT_ROW_VERIFIED","DENIED"]} | PASS |
| C-ERR | No uncaught JavaScript errors in publish paths | none | — | PASS |
| OS-01 | Halal OS + Connect navigation is preserved under the canonical M309 information architecture | Halal Operations, MERANTI Connect, Data Management, AI Assistant visible | — | PASS |
| OS-02 | Legacy Halal OS and Connect views still render for the buyer HE | All views render | {"home":true,"apps":true,"records":true,"renewals":true,"auditboard":true,"training":true,"onboarding":true,"work":true,"request":true,"impact":true,"review":true} | PASS |
| E07 | Request → Evidence → Grant → Delivery → Mapping → Impact → QA → HE stays governed; QA/HE cannot be bypassed | Exact order; out-of-order and supplier attempts denied | Requested → Evidence review → Source Approved → Grant Active → Delivered → Impact Review → QA Verified → Closed | PASS |
| E06 | A change after approval reopens impact review and preserves the old assessment | Mapping Review Required; previous impact Superseded; no forced redelivery | {"status":"Mapping Review Required","impacts":["Superseded — BOM version revised"]} | PASS |
| E08 | Unrelated buyer workflows remain unchanged | BUY-B requests identical | — | PASS |
| D05 | A revoked relationship or grant cannot authorize a new delivery | No delivery while relationship inactive; none after grant revocation | {"d5":0,"n":0,"status":"Grant Revoked"} | PASS |
| CN-02 | Grant is scoped to one recipient, item and version; no re-sharing right on a direct grant | recipient BUY-B, v2, no redistribute | {"recipient":"BUY-B","version":2,"actions":["view","receive"]} | PASS |
| D02 | Supplier cannot read buyer-private BOMs/SKUs in any reachable view | No SKU text in supplier views; bom.private denied | {"leak":false,"can":false} | PASS |
| D01 | Buyer A’s private staging records are not visible to or editable by Buyer B | Hidden in BUY-B view; approval attempt by BUY-B identity denied | {"visible":false,"user":"hana","d1b":"Needs review"} | PASS |
| E-ERR | No uncaught JavaScript errors in Connect paths | none | — | PASS |
| E01 | existing onboarding reaches a meaningful first business action | First-action card shown; steps complete in order; dashboard shows the same task | Completed — Renewal request recorded for expired certificate HC-DEMO-EXP-001 · steps=review,renewal · Setup Ready | PASS |
| E04 | Completing the first task does not imply compliance approval | Document not marked valid/approved; card says not an approval | — | PASS |
| E05 | Dashboard and onboarding read the same records | Pending task count includes the first-action task | 1 | PASS |
| E01-ERR | No uncaught JavaScript errors in the existing journey | none | — | PASS |
| E02 | new onboarding reaches a meaningful first business action | First-action card shown; steps complete in order; dashboard shows the same task | Completed — Scheme and scope confirmed; preparation tasks assigned (no submission) · steps=scope · Setup Ready | PASS |
| E02-ERR | No uncaught JavaScript errors in the new journey | none | — | PASS |
| E03 | connect onboarding reaches a meaningful first business action | First-action card shown; steps complete in order; dashboard shows the same task | Completed — Evidence reviewed and response prepared (nothing shared) · steps=profile,evidence,review,response · Setup Ready | PASS |
| E03-ERR | No uncaught JavaScript errors in the connect journey | none | — | PASS |
| P1-01 | Eight simulated sources create staged records only; labelled “Simulated connection”; no external request | staged only, label shown, 0 external | {"n":19,"allStaged":true,"tasks":0} | PASS |
| P1-02 | Conflicting values cannot be verified before correction | still conflict | — | PASS |
| P1-03 | Bulk verification only touches eligible records | no record with open issue approved | 0 | PASS |
| P1-04 | Verified candidates generate deterministic, non-duplicated tasks | same task ids after re-run | 12 tasks | PASS |
| P1-05 | Disconnect keeps verified records and review history; reconnect does not duplicate | records kept, history entry, same count after reconnect | {"kept":2,"approvedKept":2,"hist":true,"re":2} | PASS |
| P1-06 | Changing a source record’s state re-evaluates derived tasks | deferring a verified record removes its task | 12 → 11 | PASS |
| D01b | Buyer B sees none of Buyer A’s connected-source records | 0 records, no text leak | {"n":0,"txt":false} | PASS |
| P1-07 | Agent Projects: five defaults, new chat, history; replies are labelled simulated and claim no authority | 5 projects, 2 chats, simulated label | Simulated answer based on 17 verified fictional source rows in BUY-A.  Next action(s): 1. Obtain and verify missing evid | PASS |
| DATA-ERR | No uncaught JavaScript errors in data and agent paths | none | — | PASS |
| F06 | Public-demo warning appears before document intake | Warning shown on the document step | — | PASS |
| F05 | Reset removes all registered demo organizations and users and restores seed data | No registrations left after reset and reload | {"after":{"reg":false,"users":0,"orgs":0,"people":0,"seedOk":true},"afterReload":{"users":0,"orgs":0}} | PASS |
| VER-01 | Build information keeps product version, onboarding module, commit and environment separate | All four fields visible (in Demo controls) | — | PASS |
| F07 | No unapproved external data transfer occurs during synthetic workflows; third-party scripts cannot load | 0 external requests; dynamic import of a CDN script blocked | external=1 cdnImport=blocked | PASS |
| F-ERR | No uncaught JavaScript errors in reset/build paths | none | — | PASS |
| UX-01 | Buyer HE navigation is grouped by job and Demo tools are separated at the end | Home, Halal Operations, MERANTI Connect, Data Management, AI Assistant, Organization & Settings, Demo tools | ["Home","Halal Operations","MERANTI Connect","Data Management","AI Assistant","Organization & Settings","Demo tools"] | PASS |
| UX-02 | Role-based menus: supplier and distributor see no buyer-private menus; administrator sees only setup + demo tools | no Data Management / SKU impact / QA & HE approvals / Applications / Training for SUP/DIST; admin = Home, Organization & Settings, Demo tools | Home:My dashboard/Shared tasks & approvals/Notifications & activity Halal Operations:Documents & certificates/Product & source evidence/Renewals MERANTI Connect:Customer requests/Evidence review/Sharing permissions/Direct delivery Organization & Settings:Supplier profile & partners Demo tools:Scenario tests/Pilot & Value Lab / Home:My dashboard/Shared tasks & approvals/Notifications & activity Hal | PASS |
| UX-03 | Task-first dashboard: priority (or "no action needed"), four work buckets, new request listed under Waiting for others, clickable KPIs; legacy overview removed (r14, MER-007) | priority + [Action required, Waiting for others, In progress, Completed] + request waiting + 4 KPIs | {"prio":true,"start":true,"buckets":["Action required","Waiting for others","In progress","Completed"],"waiting":true,"kpi":4,"legacyRemoved":true} | PASS |
| UX-03b | The same request is the supplier's top priority with a Start task button | Start task shown, title = request | {"start":true,"title":"REQ-1 · Vanilla Flavouring"} | PASS |
| UX-04 | Certificate DATE status is computed from the stated expiry (r14 vocabulary; never "Valid"; evidence review is a separate dimension) | Expired, Expiring Soon, Expiring Soon, Within Stated Date Period, Expiry Unknown, Invalid Date, Within Stated Date Period | ["Expired","Expiring Soon","Expiring Soon","Within Stated Date Period","Expiry Unknown","Invalid Date","Within Stated Date Period"] | PASS |
| UX-05 | Documents & certificates view lists the buyer's certificates with a validity chip | tab=certificates, ≥1 row | {"tab":"certificates","rows":2,"ownOnly":true} | PASS |
| UX-06 | Request detail shows responsible party, 7-step timeline and why it cannot proceed | current step = Request Created; responsible Supplier QA; reason "Supplier review pending" (r14 wording) | Request Created / Request detail · Waiting REQ-1 · Halal Certificate · Vanilla Flavouring Overview Impact Review Waiting for Supplier QA · Evergreen Ingredients You can view this request; the next action belongs to the | PASS |
| UX-07 | An expired source document is explained as a blocker with a resolution | Certificate expired reason shown (r14 wording) | true | PASS |
| UX-08 | Bahasa Melayu switch translates navigation (draft), sets html lang and aria-pressed; Japanese still works | lang=ms, "Operasi Halal", BM pressed, JA nav | {"lang":"ms","nav":"Utama\nOperasi Halal\nMERANTI Connect\nPermintaan bukti\nPengurusan Data\nPembantu AI","pressed":"BM","ja":true} | PASS |
| UX-09 | Accessibility basics: skip link, main landmark, aria-current, live region, no positive tabindex | all true, 0 positive tabindex | {"skip":true,"main":true,"current":true,"live":true,"posTab":0,"unlabeledSelect":0} | PASS |
| UX-10 | Onboarding shows 5 user-facing stages and offers sample / import / empty start options | Stage 1 of 5 at step 1; Stage 3 of 5 (Data & setup) with 3 options at step 5; empty → first-action step | {"st0":"Stage 1 of 5: Account & organization · Account","st4":{"step":4,"stage":"Stage 3 of 5: Data & setup · Discover, import & classify","opts":["Start with sample data","Import existing data","Continue with an empty workspace"]},"st6":6} | PASS |
| UX-11 | Mobile (390 px): dashboard renders without horizontal page overflow | overflow ≤ 0 px, priority card present | {"overflow":0,"prio":true} | PASS |
| UX-ERR | No uncaught JavaScript errors in UX paths | none | — | PASS |
| UX-12 | Audit & CAPA opens with a 7-step CAPA guide (r14, MER-016) (or an explained empty state); breadcrumb shows group / page | CAPA guide; crumb "Halal Operations / Audit & CAPA" | {"guide":true,"steps":0,"crumb":"Halal Operations  /  Audit & CAPA"} | PASS |
| UX-13 | AI Assistant states what it can and cannot do, and suggested questions produce a (simulated) answer | intro + limits + question in chat | {"has":true,"cannot":true,"asked":true} | PASS |
| UX-14 | Data onboarding shows the current step, staged/review/approved/published counts and the human-approval rule | Step x / 5 + counts | Data onboarding · Step 1 / 5 Confirm which company the data belongs to. Staged rows 0 Need review 0 Approved 0 Published 0  Nothing becomes an operational recor | PASS |
| UX-15 | Demo company/role switcher is collapsed into one line so the dashboard comes first | collapsed, still available | {"closed":true,"before":true,"switcher":true} | PASS |
| UX-16 | axe-core WCAG 2.2 A/AA: no serious or critical violations on 10 key screens | 0 | 0 violations | PASS |
| UX2-ERR | No uncaught JavaScript errors in UX2 paths | none | — | PASS |
| U01 | Calendar date validation | [T,F,T,F,F] | [true,false,true,false,false] | PASS |
| U02 | Document classifier (company, certificate, unknown, BOM, training) | company_registration, halal_certificate, unknown, bom, training | ["company_registration","halal_certificate","unknown","bom","training"] | PASS |
| U03 | Permission matrix (QA publish ✗, HE publish ✓, HE of other org ✗, operator business action ✗, supplier grant ✓, supplier private BOM ✗) | [F,T,F,F,T,F] | [false,true,false,false,true,false] | PASS |
| U04 | Collision-resistant identifiers | 500 unique ids | 500 | PASS |
