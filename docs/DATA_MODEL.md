# Import Staging and Unified Domain Data Model

## Pipeline (as implemented in the browser demo)

```
Selected file / fictional fixture / pasted CSV / simulated connector
   │
Import Job ................ importJobId (JOB-… for files, IMPORT-n for CSV)
   │
Raw source reference ...... file name, source type, size, short excerpt (≤600 chars)
   │
Classification/Extraction . classification (15 types, editable), extraction method, status, confidence ("not computed")
   │
Staging records ........... D.v02.migration.drafts  |  D.v095.organizations[org].records
   │
Validation & matching ..... v07Issue(): type, names, product mapping, real dates, duplicates, ownership
   │
Human review .............. v07Approve() → reviewer, time, review signature   |  v095Approve()
   │
Controlled publish ........ v07Publish(): HE in a buyer org, signature unchanged, not yet published, no duplicate
   │
Unified domain ............ D.v02 ingredients / documents / bom (with importJobId + sourceRowId)
   │
Tasks / alerts / impact ... D.v02.tasks, D.v095 derived tasks, v04ChangeBOM / v05 reassessment
```

## Tenancy (new, `D.tenancy`)

| Entity | Fields |
|---|---|
| Organization | id (`ORG-` + 12 hex), legalName, displayName, organizationType, kind (buyer/supplier/…), country, onboardingStatus, createdAt, updatedAt |
| Facility | id (`FAC-…`), organizationId, facilityName, facilityType, address, scheme, createdAt |
| DemoUser | id (`USR-…`), displayName, email, demoIdentity=true, role, createdAt |
| OrganizationMembership | id, userId, organizationId, role, status, seed? |
| registrations | archived finished onboarding sessions |

Seed organizations stay in `D.v02.orgs`; registered organizations are added there too (with `kind` and `registered: true`) so every existing view can resolve them.

## Document provenance (upload/fixture record)

`id`, `importJobId`, `sourceType`, `name` (file), `type` (MIME), `size`, `added`, `classification`, `documentType` (fixtures), `extraction`, `extractionMethod`, `confidence`, `excerpt` (≤600), `status`, `reviewer`, `reviewedAt`, `history[]`, `version`.
Page/row/sheet references are not captured yet (no PDF/XLSX parsing in the public demo).

## Staged row (`D.v02.migration.drafts`)

`id`, `jobId`, `org`, `type` (Ingredient / Certificate / BOM), field values, `issues[]`, `status` (Needs review → Verified for import → Published / Excluded / Rolled back), `reviewedBy`, `reviewerId`, `reviewDate`, `reviewSignature`, `corrected`, `recordId`, `publishedAt`, `importDocumentId`, `provenance`.

## Domain entities kept separate

Supplier (organization) · Manufacturer (field on evidence) · Supplier Product (`products`) · Buyer Ingredient (`ingredients`, per buyer) · BOM (`bom`, per buyer, versioned) · SKU (on BOM rows) · Facility · Application · Evidence Document (`documents`, `evidence`). SKU impact is computed only from **verified** ingredient-to-product mappings plus BOM rows (`v02Impact`), never from name matching.

## Persistence

`localStorage['ai-halal-v06-data']` with `appsVersion: 6`. The r11 additions are additive (`D.tenancy`, extra fields), so existing saved browser data loads without migration; old `new-registrant` sessions are not converted (start a new registration or reset). A versioned migration is listed in the gap register for any future breaking change.


---

## Ver.0.10.0 candidate (r14) update — 2026-12-07

Additive fields (no destructive migration): `v02.invitations[]` {id, from, to, status, createdBy, createdAt, decidedBy, decidedAt}; `relationship.history[]`; `v02.certReviews[]` {id, buyer, key, version, dims{7}, note, status, reviewer, role, at, dateStatusAtReview}; `v02.settings.expiringSoonDays` (30/60/90); `impact.severity/assignee/due/history`; `task.outcome` {what, at, actor, org, sourceTask}; `tasks[kind='prep']`; `organization.scheme` (tenancy and v02 orgs) and `facility.scheme`; upload `hash`, `extractionMethod` ∈ {manual entry, browser text read, csv parse, xlsx parse, synthetic fixture, none}; staged row `extractionMethod`, `provenance`. See ADR-001.
