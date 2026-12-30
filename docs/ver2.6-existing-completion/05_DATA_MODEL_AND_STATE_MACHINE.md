# 05 Data model and state machine

One store, as before: `D.v02` for business records, `D.tenancy` for companies and memberships, `D.capas` and `D.training` scoped by company. Ver 2.6 adds fields, not stores.

| Added | Where | Meaning |
|---|---|---|
| `xaSettings[company]` | `D.v02` | Company size, Procurement progress view |
| `xaNoExpiry[company, document]` | `D.v02` | A person confirmed that this version states no expiry |
| `bom[].id`, `bomHistory[]` | `D.v02` | Stable line IDs and corrections |
| `baseExpiry`, `expiredRoute`, `previousApplication` | application | Expiry entered, decision on an expired certificate, earlier application |
| `facilities[]` | membership | Assigned facilities. Missing means all, except for a premises PIC: none |
| `noSelf` | approval template | Submitter cannot approve |
| `kind`, `provider`, `expiry`, `evidence` | training | Training details |

```mermaid
stateDiagram-v2
  Draft --> Preparing: edit
  Preparing --> InReview: submit, every item ready
  InReview --> Approved: last configured step
  InReview --> Changes: changes requested or rejected
  Changes --> Preparing: edit
  Approved --> Preparing: linked content changed
  Approved --> Filed: person records a filing
```

| Move | Refused when |
|---|---|
| Submit | An item is missing, unknown or expired; a step has no active member who can approve |
| Decide | Wrong role or company, inactive membership, unknown decision, changed version, submitter when forbidden |
| Record a filing | Not approved, or changed after approval |

**Migration.** `xaMigrate` adds missing fields and gives the same result when repeated. A state saved by the real Ver 2.5 (`tests/fixtures/state-v25.json`, fictional) opens with every record.

**Going back.** Ver 2.5 ignores the added fields. No record is deleted.

**Failure.** A save that the browser refuses is shown to the person and stays visible until a save works. An import that fails in the middle is undone.
