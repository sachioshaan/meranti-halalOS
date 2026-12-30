# 05 Data model and state machine

One new store, `D.v02.rg`: `schema`, `seq`, `records[]`, `samples`, `base`. All 41 record types use it. No scheme has its own database.

| Field of a record | Meaning |
|---|---|
| `id`, `t`, `org`, `fac` | Stable ID, type, owner company, facility |
| `f`, `evidence[]` | Values; evidence references with expiry or "no expiry stated" |
| `status`, `ver`, `vers[]`, `hist[]` | State, version, earlier versions, history with person and role |
| `refv` | Versions of everything it refers to, taken at acceptance |
| `editedBy`, `submittedBy`, `capa` | Separation of persons, CAPA link |

```mermaid
flowchart LR
  Company --> Facility
  Company --> Product
  Product --> Formula[Formula, recipe, composition]
  Formula --> Material[Existing material]
  Origin --> Material
  Formula --> Origin
  Process --> Lot
  Formula --> Lot
  Livestock --> Day[Daily record] --> Lot
  Agreement --> BrandProduct[Brand product] --> View[BOM view] --> Grant --> Brand
  Lot --> Application
  Formula --> Application
  Application --> Approval --> Handoff[Simulated handoff]
  Rule[Requirement version] -. warns .-> Lot
```

```mermaid
stateDiagram-v2
  Draft --> InReview: submit, nothing open
  InReview --> Accepted: another person
  InReview --> Returned: reason
  Returned --> InReview
  Accepted --> Draft: edit, next version
  Accepted --> Accepted: confirm after a change, next version
  Accepted --> OnHold: reason
  OnHold --> Accepted: another person, CAPA closed
  Accepted --> Retired: reason
```

Other life cycles (test, complaint, consignment, grant, two-company approval, change request) are listed in 03.

| Rule | Behaviour |
|---|---|
| Current | Accepted, not expired, no open problem, and everything it refers to is current and unchanged |
| A source changes | Every record above it, and the application, asks for a new look. The approval ends |
| Filed application | Stays locked. The change is noted on it |
| Duplicates, orphans, loops | Refused |
| Old open copy | Refused when somebody else saved first |
| Accepted formula | Updates the product BOM and keeps the earlier lines in `bomHistory` |
| Links | Application field `rg[]`; reasons for "not applicable" in `rgNA` |

**Migration.** Data of Ver 2.5 and Ver 2.6 (`tests/fixtures/`) opens with every record. Opening it again changes nothing. The new companies are added once, when somebody chooses one of them.

**Going back.** Ver 2.6 ignores the new store. The added companies, products and BOM lines stay visible there as ordinary fictional data. No record is deleted.

**Failure.** Full browser storage is reported (fault injected). A refused save keeps the entries on the screen, also after a reload.
