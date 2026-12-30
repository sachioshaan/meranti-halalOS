# 03 — Workflow specifications (as implemented)

## Retrieve
1 Source & facility (MYeHALAL historical — simulated; fictional archive; application already in MERANTI; local file → Data Management Imports) · 2 list (own organization only) · 3 preview (unknown fields shown as Unknown) · 4 load & match · 5 human review → stage → publish · 6 open in Applications.

Match results: Exact match (reused), Possible match (org name variant, same supplier product with a different ingredient name), New record, Duplicate candidate (repeated row, already-staged row, already-retrieved application), Conflicting record (facility address, older certificate), Missing information (no SKU, no supplier product, decision date). Possible matches and conflicts always need a QA/HE decision; master values are never overwritten (a source value can only be kept as a remark).
Publication: new ingredients/certificates → `v07Stage` (Review Inbox) → QA/HE verify → HE publish (ingredients land as **Unverified**). Then the HE publishes one historical application (`internalStage: Filed (external)`, `externalStatus: Historical record … not verified`, `provenance` with the source snapshot). Re-retrieval is recognised as a duplicate.

## Renew
1 baseline (filed or retrieved application) · 2 compare · 3 review changes (QA/HE mark items reviewed with a note) · 4 renewal draft · 5 continue in Application Management (existing review/approval, package and simulated handoff).
Compared areas: company name, facility, scheme, SKUs (unchanged/removed/added), BOM per SKU (ingredients and version), supplier per ingredient, certificates/documents (modified/expired/missing), training. Change types: Unchanged, Added, Removed, Modified, Expired, Missing, Unverified, Requires reassessment. The draft reuses unchanged SKUs and evidence, records `provenance.baseline`, and creates one task per actionable difference (no due date). One open renewal per parent; the parent record is never modified. Status shown: Draft preparation / Missing information / Internal review required / Ready for simulated submission (= internally approved).

## Apply
1 scope (active facility, one of 9 schemes, name, optional scope note) · 2 records (SKUs, evidence; ingredients derived from BOM) · 3 missing-information check (existing readiness rules) and draft creation · 4 simulated form mapping · 5 internal review & approval, simulated submission (existing).
Mapping statuses: Mapped, Missing, Conflicting (facility not registered for the scheme; expired evidence), Not applicable (scheme has no such record area), Manual input required, Review required (unverified ingredient / unreviewed evidence). Every field also shows "VALIDATION REQUIRED" because the mapping is simulated. Application-owned fields (scheme fields, declarations) can be corrected and are saved to the application (version + history); master-owned fields (applicant, registration number, facility, address, ingredients, evidence, contact) are read-only with their owner named. QA/HE mark fields reviewed; a later change makes the review "Changed — review again".

## Sync
1 system (MYeHALAL applications / MyHALALINGREDIENTS ingredients / e-Cert certificates — all SIMULATED · NON-LIVE) · 2 discrepancy review · 3 completion report.
Statuses produced: Matched, MERANTI only, External simulation only, Different value, Different version, Missing reference, Mapping required, Conflict, Failed (malformed row); review states Open, Resolved, Deferred. Resolutions (QA/HE only): keep MERANTI value, stage for review (Data Management), create follow-up task (deterministic id), defer. A job can be completed only when no discrepancy is open. Re-running creates a new history entry, carries earlier resolutions forward and never duplicates tasks or staged rows.
