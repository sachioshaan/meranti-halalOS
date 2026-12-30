# 15 — Historical Data Import (HDI) specification (as implemented)

Status: **IMPLEMENTED · TESTED** on branch `feature/m1211-hdi-connector`. Decision status: PROPOSED (CEO review).
Code: `public/hdi/parsers.js` (parsers), `public/hdi/workflow.js` (workflow), samples `public/samples/hdi/` (generator `tools/hdi/make_samples.py`).
Tests: `tests/hdi-parsers.test.mjs` (node:test, 11), `tests/m1211-hdi.part.mjs` (HDI-001…018 + HDI-X01…X06, browser).

## Purpose
A first-time customer uploads documents of a past halal application. MERANTI reads them in the browser and shows every extracted value with its source. A person reviews the values. The result becomes **one canonical historical application** in `D.v02.applications` with stage `Historical record (imported)`. The import never creates a filing, never sets an official status and never invents a certification outcome.

## Entry points
- Assistant home → Retrieve card → **Import Historical Application from Documents**.
- Retrieve workflow → source “Uploaded historical documents” continues as an import. The Retrieve session is closed as `Cancelled` with the log entry `CONTINUED_AS_IMPORT`.
- Completion actions: Open Application, Start Renewal, Start New Application, View Import History, Return to Assistant.

## The seven steps (session kind `import`)
| Step | What happens | Gate |
|---|---|---|
| 1 Upload | File picker (max 8 files, 2 MB each, 6 MB total). Type is detected from the file's first bytes (magic bytes), not from its extension. SHA-256 is computed. A file uploaded twice in the same session is flagged as a duplicate. A file that was already imported is detected by hash. Bytes stay in an in-memory map and are **never written to localStorage**. | Synthetic-data warning shown before upload |
| 2 Extract | Real parsers run on the bytes (see 16). Each document shows its status (Extracted / Partially extracted / Unsupported / Failed) and parse method. | Per-file timeout 4 s |
| 3 Preview | Grouped view: Organization, Facility, Application, Products, Ingredients, Manufacturers, Suppliers, Certificates, BOM. Every value shows its source (file · page/line or sheet/row/column) and its status (Extracted / Missing / Invalid / Ambiguous / Reviewed). A reviewer may correct a value or mark it Unknown. Doing so makes any earlier review stale. | Conflicts, invalid values and a missing application reference block matching |
| 4 Match | Matched against MERANTI master data. Organization by normalised legal name. Facility. Supplier product by certificate reference, then by supplier + name (**never by name alone**). Statuses: Exact Match, Possible Match, New, Duplicate, Conflict, Missing, Invalid, Expired, Needs Review. | Another organization's documents → Conflict with only “Not the same entity — stop” |
| 5 Human review | Each item that needs review takes a decision, for example: link to existing, stage as new for review, mark as unknown, keep source value as a remark, request additional evidence, or record as expired historical evidence. Nothing is auto-confirmed. | All items decided; the review signature is bound to the decisions |
| 6 Import | Halal Executive only. **All-or-nothing:** D is snapshotted, then the existing Retrieve stage + publish path runs, then source documents, unknowns, reviewed fields and evidence tasks are written. On any error D is restored and `HDI_IMPORT_ROLLED_BACK` is audited. | Refused if: wrong role, organization mismatch, stale review, or duplicate (`HDI_DUPLICATE_REFUSED`) |
| 7 Completion | Summary of created, linked, staged, unknown and evidence-task items, plus the five follow-up actions. | — |

## Data written (one canonical store)
- `D.v02.applications`: one application with `internalStage: 'Historical record (imported)'`. It also carries `historical.sourceLabel`, a verification note, `provenance.unknown[]`, `sourceDocuments[]` (name, size, SHA-256, method — never content) and `reviewedFields[]`.
- Data Management (`v07Model()`): one Import History job plus staged rows in the Review Inbox (existing Retrieve path).
- `d.tasks`: evidence tasks (kind `evidence`).
- Audit and application log: `APP_HDI…`, `HDI_IMPORTED`, `HDI_DUPLICATE_REFUSED`, `HDI_ORG_MISMATCH`, `HDI_IMPORT_ROLLED_BACK`.

No second application database exists. INT-09 asserts that the assistant store holds no `applications` key.

## Scenarios (synthetic library)
| Scenario | Files | Expected behaviour (tested) |
|---|---|---|
| A | 1 two-page PDF application, 4 XLSX lists, 1 certificate PDF | Full import, with exact, possible, new, conflict and expired items (HDI-005…013) |
| B | JSON export + CSV raw materials | Renewal with differences (HDI-X04) |
| C | 3 CSV with a missing facility, the impossible date 31/02/2021 and an unmapped SKU | Missing/Invalid values block matching until settled (HDI-X03, HDI-010) |
| D | Scenario A uploaded again | Duplicate refused, nothing written (HDI-013) |
| E | PDF of Harbor Foods uploaded in Nusantara Foods | Organization conflict; only “stop”; import refused and audited (HDI-016) |
| invalid | Corrupted XLSX, empty CSV, PNG image, scanned PDF without text, CSV with markup/formulas | Reported and never crash; OCR is not available (HDI-014, HDI-P03) |

## Limits (NOT IMPLEMENTED)
- No OCR. Scanned PDFs and images report “OCR is not available”.
- No DOCX. These files are refused.
- No external AI or LLM.
- No confidence scores (the field stays `null`).
