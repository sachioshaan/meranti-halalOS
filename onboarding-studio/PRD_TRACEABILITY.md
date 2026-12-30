# PRD_TRACEABILITY — Requirement → Implementation → Test

Paths are relative to `public/onboarding/js/`. Test IDs refer to `onboarding-studio/tests/` (T01–T30 = change request §8; SEC-* / CONTRACT = additional). E2E = browser steps in `scripts/e2e.mjs`.

## Screens (§2)

| Requirement | Implementation | Tests |
|---|---|---|
| UI-01 company/facility/business category/contact/language, save & resume, Draft/Confirmed | `ui/app.js` screen01; `core/service.js` updateOrganization / confirmOrganization / updateFacility / createFacility / saveSession | T01, T02, E2E 2·15 |
| UI-02 source choice (Local/Drive/Dropbox), data kinds, range, owners, first scope, Simulated label | screen02; setScope / approveScope / createConnectorJob | T30, E2E 3 |
| UI-03 CSV/XLSX, PDF samples, manual entry, progress/errors, duplicate-job prevention | screen03; `core/importers.js` ingestFile / sniffType; createPdfSampleJob; createManualRecord; preJobChecks | T05–T09, T26, E2E 4·5 |
| UI-04 document type, field/value, source row/page, method/uncertainty, correction | screen04; confirmMapping; `core/mapping.js`; extractCertificateFromPages | T05, T07, T08, E2E 6 |
| UI-05 issue classification, source comparison, correction, merge candidates, reject, defer, QA verify | screen05 / reviewCard; validateRecord; resolveIssue; editRecord; qaDecide | T10–T16, E2E 7·8 |
| UI-06 Verified/Unresolved/Unknown; important impact never assumed without confirmation | screen06; relationshipView; setSkuCoverage; evaluateImpact | T24, E2E 9 |
| UI-07 diff preview, HE approval, dependency check, publish, first task completion, First Value | screen07; publishPreview; heApprove; publish; completeTask | T04, T17–T22, E2E 10–12 |
| UI-08 job/record history, counts, failure reasons, retry, reversal, additional import | screen08; retryJob; requestReversal / approveReversal; exportCsv; verifyAuditChain | T25, T26, T30, E2E 13 |
| UI principle: where you are, next step, open items, why blocked, how to fix | `ui/app.js` guide() | All E2E steps (guide bar always visible) |
| Languages: EN/JA (P0), MS extensible, display vs stored ISO dates | `ui/i18n.js` (`t.date` uses Intl for display; storage is ISO) | E2E 14 |
| DEMO / SYNTHETIC DATA / NO LIVE API / NOT CERTIFICATION DECISION on every screen | `ui/app.js` render() banner + footer | E2E 1 |

## Technical scope P0 (§3)

| Requirement | Implementation | Tests |
|---|---|---|
| Simulated membership / role / permission model decided by a central policy | `core/policy.js` allow(); guard() in the service | T03, T27, T29 |
| CSV: RFC 4180 quoting, encoding, columns, rows, headers | `core/csv.js` | T05, T06, SEC-02 |
| Real XLSX parsing (P0 met) | `core/zip.js`, `core/xlsx.js` | T07, SEC-02 |
| Text-PDF sample extraction simulation, manual entry | createPdfSampleJob, createManualRecord | T08, T09, T15, SEC-04 |
| Import Job / Source File Ref / Row Provenance / Staged Record / Validation Issue / Review Decision / Published Entity / Change Event / Task / Audit Event | `core/service.js` (ERD in ARCHITECTURE.md) | T05–T26 |
| Duplicates (in job, vs master), expiry, fuzzy matching, no auto-merge | validateRecord, resolveIssue | T10, T11, T12, T20 |
| QA verification separate from HE approval; hash at approval must equal hash at publish | qaDecide, heApprove, prePublishProblems | T04, T14 |
| Dependency-safe publish, idempotency, partial-success tracking, retry | publish (per-group snapshot and rollback, idempotencyKey), resolveDeps | T17, T18, T19 |
| Core Activated only when the task is completed (creating it is not enough) | ensureFirstTask, completeTask | T21, T22 |
| Re-import / revision diff and re-review; reversal as a compensating event with history | REVISION_CANDIDATE, reviseEntity, evaluateImpact, approveReversal | T23, T25, T26 |
| Automated tests, failure reasons, reproduction steps, synthetic data only | `tests/`, `scripts/run-tests.mjs`, TEST_REPORT.md | All |

## Errors to avoid (§6.3)

| # | Error | Prevention | Tests |
|---|---|---|---|
| 1 | Import success → automatically Verified/Approved | Staging always lands in `needs_correction` / `needs_human_review` | T05 |
| 2 | Showing missing or expired data as "OK" | REQUIRED_MISSING / CERT_EXPIRED block; expired can only be stored as `expired_retained` | T12 |
| 3 | No SKU found = No impact | `unknown` unless a person confirms BOM coverage | T24 |
| 4 | Keeping an existing buyer approval just because a new certificate was registered | Publishing a revision sets linked ingredients to `re_evaluation_required` and creates a re-evaluation task | T23 |
| 5 | Duplicate publish, duplicate task on retry, writing to the wrong buyer | idempotencyKey, per-record publishedEntityId, task unique per sourceEventId, organisation check | T17, T18, T20 |
| 6 | Rollback that affects other records | REVERSAL_BLOCKED lists dependents and next steps | T25 |
| 7 | AI deciding grant/publish/certification | No AI. Instruction-like text in documents is only flagged as INSTRUCTION_LIKE_TEXT | SEC-04 |

## Roles, access (§4) and security (§7)

| Requirement | Implementation | Tests |
|---|---|---|
| Check both display and execution; do not trust the organisation chosen in the UI | UI uses `can()` (= allow) for buttons; the service re-checks allow() every time | T03, T29, E2E 9 |
| Distinguish Platform Admin from Org Admin | Demo Operator has a `platformRole` and no organisation data rights | T27, T29 |
| Fields / rows / jobs / sources / exports are covered too | getJob / getSourceRecords / getRecords / getReviewDecisions / exportCsv / search / buildAdapterPayload | T27, CONTRACT |
| Segregation of duties (initiator ≠ final approver) | importer ≠ QA verifier; QA verifier ≠ HE approver; reversal requester ≠ reversal approver | T29, T25 |
| CSV formula injection, HTML escaping | csvSafeCell, escapeHtml, CSP | T28 |
| XLSX formulas/external references not evaluated, macros refused, zip bomb | xlsx.js / zip.js | T07, SEC-02 |
| Text in PDFs never treated as instructions | extractCertificateFromPages (extraction only) | SEC-04 |
| Browser-only storage → always show Synthetic; do not store originals | storage.js, sourceFiles.storedContent=false | T09, visual (banner) |
| State that browser history is not a formal tamper-resistant audit | Audit log heading, verifyAuditChain | SEC-05 |

## Integration contract (§5.3)

| Requirement | Implementation | Tests |
|---|---|---|
| Publish to an independent fixture domain, never the main store | `st.domain` (in browser) | — |
| Adapter spec, referential integrity, sample JSON, schema validation, idempotency keys | `core/adapter.js`, DOMAIN_CONTRACT.schema.json, samples/adapter_payload_sample.json | CONTRACT ×3 |
