# 03 — Canonical data model

**Owner:** `D.v02.applications` (the store Connect impact already referenced). Schema flag `D.v02.rsSchema = 1`; the migration runs once per data set (also after "Reset demo data").

```json
{
  "id": "APP-2501", "buyer": "BUY-A", "facility": "FAC-A1", "name": "Vanilla Snack Line",
  "type": "New | Renewal | Amendment", "parent": "APP-2409 (Renewal/Amendment only)",
  "scheme": "PR | PM | SC03 … SC07 | OEM | SC09", "responsible": "aina",
  "skus": ["SKU-A01"], "docs": ["PRD:SP-101"],
  "fields": {"processAids": "…"}, "declarations": {"noNonHalal": true},
  "version": 3, "internalStage": "Draft | Preparing | In internal review | Changes requested | Rejected | Approved for filing | Filed (external)",
  "externalStatus": "Not filed | Filed externally (reported by user, unverified)",
  "round": {"n": 1, "version": 3, "template": {"steps": []}, "decisions": []},
  "approvedSnapshot": {"version": 3, "sources": {"SP-101": 2}},
  "filing": {"mode": "manual | simulated", "ref": "…", "by": "aina", "note": "…"},
  "history": [{"event": "CREATED", "by": "aina", "role": "Halal Executive", "version": 1}],
  "legacyId": "APP-2409 (migrated records only)"
}
```

Links are **references**, never copies: products via `skus` → `bom` → `ingredients`; evidence via `docs` keys from `mxCertRows()` (`PRD:` / `DOC:`). Readiness is computed on read (`rsReadiness`).

Other new stores in `D.v02`: `approvalTemplates[org]['application-package']`, `integrationEvents[]`, `myhi{ingredientId}`, `ecerts[]`, `rsAudits[]`.

## Legacy migration
| Legacy `D.applications` | Canonical id | Rule |
|---|---|---|
| APP-2408 Central Kitchen Renewal (PM) | APP-2408 | same id, `type: Renewal`, scheme PM, `legacyId` set |
| APP-2409 Beverage Product Certification | **APP-2409-L** | id collided with canonical APP-2409 → suffix `-L` |
| APP-2410 (OEM) | APP-2410-L | collision → `-L` |

Each legacy record gets `migratedTo`; `openApp(legacyId)` now opens the canonical record. Verified by F-DAT-01.
