# 18 — Mock portal specification

**MOCK MYeHALAL — SIMULATED TRAINING ENVIRONMENT.** This is a fictional training form and a development artifact only. It is not affiliated with JAKIM or any authority, accepts no real submission and stores nothing outside the browser.

- Code: `public/connector/portal.js` (`MockPortal`) and `public/connector/fieldmaps.js` (field maps). Standalone page: `public/mock-portal/` (`?form=v2` for version 2, plus a reset button).
- In the app, the same form is mounted next to the connector side panel (Browser Connector Demo).

## Pages
| # | Page | Content |
|---|---|---|
| 1 | Application Overview | Application reference, application type (New/Renewal), certification scheme (the nine MERANTI scheme codes PR, PM, SC03–SC07, OEM, SC09), company, facility, application status (portal-owned, read-only “Draft (simulated)”) |
| 2 | Company & Facility | Legal company name, registration reference (v2: “SSM reference”, renamed), facility name, facility address, contact information (v1 only; **unsupported**: MERANTI has no source) |
| 3 | Products | Rows: product name, SKU, category, facility, supporting documents |
| 4 | Raw Materials | Rows: ingredient name, category, manufacturer, supplier, halal certificate reference, certificate expiry (date), related product. v2 adds “Country of origin” (unsupported). |
| 5 | Supporting Documents | Rows: document type, reference, expiry, review status, associated item |
| 6 | Review | Counts of entered / missing required fields, **Save draft (simulated, this browser only)**, and a **disabled** “Submit — not available in this simulation” |

## Versions
- **v1:** the base form.
- **v2:** renames `reg_ref` → `ssm_reference`, removes `contact` and adds the unsupported ingredient column `origin`. It exercises version detection and the field map (BCP-001, BCP-016).

## State and storage
- Form state is kept in memory per mount key.
- **Save draft** writes `localStorage["mock-mye-draft"]` = `{format:'mock-mye-draft', simulated:true, formVersion, savedAt, values, rows}`. Nothing else is stored.
- MERANTI Sync reads only this key, and only when `simulated === true`.
- Reset: the standalone page's reset button, or `MockPortal.reset(key, localStorage)`.

## Sample error injections (Mode A demo)
| Injection | Effect |
|---|---|
| prefill | Typed into the form: different company and address |
| renamed | Field name changed |
| removed | Field removed |
| readonly | Field read-only |
| portalOnly | An extra ingredient row that exists only in the portal |
| invalidExpiry | Invalid expiry in the package |
| duplicate | Duplicate ingredient in the package |
| interrupt | Stops after 8 writes |
| v2 | Uses form version 2 |

## Changed in this PR
The scheme options were first invented codes (CS, CG, PH, AB, LG, MD), so 7 of the 9 MERANTI schemes could not be carried. They now equal the MERANTI scheme registry (INT-13).
