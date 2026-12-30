# Evidence Review State Machine

Four independent dimensions replace the single ambiguous "Approved". `mxRowStates(row)` computes them for staged rows and the onboarding review shows all four as separate chips.

## 1. Extraction

```
Not processed ──► Extracted
      │            Partially extracted   (text longer than the kept excerpt)
      └──────────► Extraction failed     (read error)
```
Public demo: TXT/CSV/JSON are read locally; PDF/images are **Not processed** (OCR disabled); fixtures are "Synthetic fixture — no OCR executed".

## 2. Data review

```
Unreviewed ──► Needs correction (issues) ──► Corrected (edited) ──► Human verified
      ▲                                                                  │
      └────────────── any edit resets review (v07Edit) ◄─────────────────┘
```
Human verified = `v07Approve` with no open issues; it records reviewer, time and a signature of the reviewed values.

## 3. Evidence review (certificates)

```
Not assessed ─► Assessment required ─► Evidence verified for defined internal purpose
                       │                      │
                       ├─► Expired            ├─► Superseded (new version / BOM change)
                       ├─► Insufficient       └─► Rejected
                       └─► Rejected
```
Implemented now: Not assessed, Assessment required, Expired (automatic when expiry < today), Superseded (via the Connect reassessment flow), and "Expired" set by the first-action review. "Verified for defined internal purpose" is reached only through the Connect flow (Supplier QA source approval → buyer QA → HE close). Issuer recognition and scope are always **Verification required**; nothing is declared halal-valid from file content.

## 4. Publish

```
Not eligible ─► Ready for publish ─► Published ─► Reversed (rollback, history kept)
```
Publish requires: Human verified, HE in the owning buyer organization, unchanged review signature, no previous publish, no validation issue at publish time.

## Certificate validation rules

| Rule | Status |
|---|---|
| Expiry is a real calendar date | Implemented (`mxValidDate`) |
| Expired / approaching expiry flagged | Expired implemented; approaching-expiry window is a policy setting still to decide (Connect renewals view has its own) |
| Issuer, certificate number, supplier/manufacturer captured | Required in Connect extraction (`v02Extract`); certificate number + expiry required in CSV staging |
| Scope and linked supplier products | Linked product required for ingredients; scope not modelled yet |
| Issuer recognition actually verified | Not automatable here → always "Verification required" |


---

## Ver.0.10.0 candidate (r14) update — 2026-12-07

State machine unchanged. New projection for display only: 7 steps (Request Created → Supplier Responded → Evidence Reviewed → Sharing Permission Granted → Evidence Delivered → Buyer Review → Internal Closure) + Completed, with categories Waiting / Review / Approved for Next Step / Blocked / Rejected-Returned / Revoked / Superseded / Completed. Grant Revoked and Extraction discrepancy show as branch states, never as progress. Relationship checks now use the product's own organization. Certificate evidence review is a separate record (`certReviews`), see CERTIFICATE_STATUS_SPEC.
