# Certificate Date / Evidence / Issuer-Scope Specification — MER-005

Status: **IMPLEMENTED · TESTED** (CERT-01…06, DOC-04, UX-04, SCN-B). The word "Valid" is never shown for a certificate.

A certificate row answers three separate questions.

## 1. Date status — `mxDateStatus(expiry)`

Calculated on the Asia/Kuala_Lumpur calendar date (`v02Now()`), so the result does not depend on the viewer's time zone.

| Code | Label (EN / JA / MS draft) | Rule |
|---|---|---|
| unknown | Expiry Unknown / 有効期限不明 / Tarikh Tamat Tidak Diketahui | no stated expiry |
| invalid | Invalid Date / 日付が不正 / Tarikh Tidak Sah | not a real calendar date (`mxValidDate`) |
| expired | Expired / 期限切れ / Tamat tempoh | days < 0 |
| soon | Expiring Soon / 期限間近 / Hampir Tamat | 0 ≤ days ≤ window |
| within | Within Stated Date Period / 記載期間内 / Dalam Tempoh Tarikh Dinyatakan | days > window |

Window: `v02().settings.expiringSoonDays` ∈ {30, 60, 90}, default 90. **PROPOSED operational default, not a regulatory requirement.** Only HE/QA (`cert.review`) can change it; each change is audited (`POLICY_CHANGED`). Every count, filter, alert and task uses this one function.

## 2. Evidence review — `mxEvidenceOf(row)`

Not Assessed · Review Required · Information Verified · Evidence Verified for Internal Use · Insufficient Evidence · Rejected · Superseded.

* Default: Not Assessed. A closed Connect request for the same buyer, product and version → Evidence Verified for Internal Use.
* A person records a review (`mxCertReview`) with seven dimensions (issuer, recognition status, certificate number, product scope, facility scope, supplier/manufacturer match, applicable version), each `verified / mismatch / not checked`, plus a note.
* Result: Reject → Rejected. Any mismatch in supplier match, product scope, number or version → Insufficient Evidence. An expired, invalid or unknown date → **capped at Insufficient Evidence**, even if every dimension is verified. All verified → Evidence Verified for Internal Use (HE) or Information Verified (QA). Otherwise Review Required.
* Reviews are appended to `v02().certReviews` (never overwritten). A review for an older version shows as Superseded in the history.
* Only HE or QA of the buyer may review (`cert.review`); suppliers and other buyers are refused.

## 3. Issuer / scope — `mxIssuerScope(row)`

Verification required (default) · Verified by reviewer (all seven dimensions verified) · Mismatch found · Supplier-side (supplier's own view).

## 4. Screens

* Table columns: Document | Stated expiry | Date status | Evidence review | Issuer / scope | Next action. Filters: All, Requiring attention, Expired, Expiring soon, Evidence review needed, each with its count (the dashboard KPI opens the same filter and shows the same number).
* Detail panel: number, issuer, supplier, stated expiry, version, the three chips, the not-authenticity disclaimer, related ingredients / SKUs / applications (buyer only), current issue and next action, the review form, and history (reviews, grants, deliveries, audit).
* Next action: expired or invalid → "Replacement required — request renewal" (or "view request" when one is open); expiring → "Request renewal"; not reviewed → "Review issuer, scope and evidence".
* Request renewal (`mxRenewal`) opens the request form with the product pre-selected and audits `RENEWAL_STARTED`; the new version needs a new review and a new grant.

## 5. Disclaimer (shown on the detail)

A date inside the stated period is not proof of authenticity, issuer recognition, product or facility coverage, or acceptance by a certification authority. MERANTI makes no official halal decision.
