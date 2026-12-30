# 08 Backend preparation for a future Pilot

**Design only.** Nothing was provisioned and no live service, key or account was created. This is the Ver 2.3 delta to `docs/client-ready-demo/06_TRACK_B_BACKEND_DESIGN.md`, which stays valid. The candidate still enforces its rules in the browser.

## 1. Domain model

```mermaid
erDiagram
  ORGANIZATION ||--o{ FACILITY : owns
  ORGANIZATION ||--o{ MEMBERSHIP : has
  APP_USER ||--o{ MEMBERSHIP : holds
  ORGANIZATION ||--o{ RELATIONSHIP : "supplier or distributor"
  ORGANIZATION ||--o{ SUPPLIER_PRODUCT : publishes
  SUPPLIER_PRODUCT ||--o{ PRODUCT_VERSION : has
  PRODUCT_VERSION }o--|| MANUFACTURER_SITE : "made at"
  PRODUCT_VERSION ||--o{ CERTIFICATE_VERSION : "covered by"
  ORGANIZATION ||--o{ INGREDIENT : owns
  INGREDIENT }o--|| SUPPLIER_PRODUCT : "mapped to"
  ORGANIZATION ||--o{ SKU : owns
  SKU ||--o{ BOM_VERSION : has
  BOM_VERSION ||--o{ BOM_LINE : contains
  BOM_LINE }o--|| INGREDIENT : uses
  FACILITY ||--o{ APPLICATION : "applies for"
  APPLICATION ||--o{ APPLICATION : "renews or amends"
  APPLICATION ||--o{ APPROVAL_ROUND : has
  APPROVAL_ROUND ||--|| APPLICATION_SNAPSHOT : freezes
  APPROVAL_ROUND ||--o{ DECISION : records
  EXCHANGE_REQUEST ||--o{ GRANT : allows
  GRANT ||--o{ DELIVERY : produces
  GRANT }o--|| CERTIFICATE_VERSION : "exact version"
  CHANGE_NOTICE ||--o{ IMPACT_ASSESSMENT : triggers
  IMPACT_ASSESSMENT ||--o| CAPA : "may open"
  ORGANIZATION ||--o{ TASK : owns
  ORGANIZATION ||--o{ AUDIT_EVENT : owns
```

| Entity | Key and uniqueness | Rule |
|---|---|---|
| Every tenant record | `id` (server), `organization_id` not null, `version`, `created_by`, `created_at` | Owner comes from the session, never from the request body |
| Facility | unique (`organization_id`, `code`) | Unknown owner goes to quarantine |
| Certificate version | unique (`product_id`, `issuer_id`, `number`, `version`) | Unknown issuer, scope or expiry stays "unknown" |
| Snapshot | (`application_id`, `application_version`), content hash | Never updated |
| Exchange request | one open request per (`buyer_id`, `product_id`) | Reuse the open one |
| Grant | exact version, recipient, expiry, revoked at | No inheritance to a newer version |
| Import | unique (`organization_id`, `source_hash`, `row_key`) | Repeat import changes nothing |

## 2. Architecture

```mermaid
flowchart LR
  B[Browser, no secrets] -->|session cookie| A[API]
  A --> P[Policy check: member, role, company, facility, grant]
  P --> S[Domain services]
  S --> D[(Database with row-level security)]
  S --> U[(Append-only audit)]
  S --> Q[Upload quarantine]
  Q --> M[Malware scan and isolated parser]
  M --> O[(Encrypted document store)]
  S -. later, after approval .-> C[Authorized connectors]
  S -. later, after approval .-> I[AI on authorized records of one company]
```

Two independent barriers: the policy check and row-level security. Development, Preview, Pilot and Production use separate databases, stores and keys. Preview holds synthetic data only. Backup restore is rehearsed before Pilot. Retention and deletion periods need a legal decision.

## 3. API contracts

Every call: identity and company from the session; `Idempotency-Key` for create, commit and transfer; `If-Match: <version>` for changes; `X-Correlation-Id` written to the audit.

| Call | Allowed | Main failures |
|---|---|---|
| `GET /v1/applications?stage=&facility=&cursor=` | members | none, rows are filtered |
| `POST /v1/applications` | HE, QA, R&D, premises roles | `VALIDATION`, `DENIED` |
| `PATCH /v1/applications/{id}` | same, owner company | `VERSION_CONFLICT`, `NOT_FOUND` for another company |
| `POST /v1/applications/{id}/submissions` | same | `READINESS_OPEN` with item list |
| `POST /v1/applications/{id}/decisions` | role of the current step | `WRONG_STEP`, `COMMENT_REQUIRED`, `STALE_APPROVAL` |
| `POST /v1/exchange-requests` | HE, Procurement | returns the open request when one exists |
| `POST /v1/exchange-requests/{id}/grants` | supplier QA | `VERSION_NOT_APPROVED` |
| `POST /v1/exchange-requests/{id}/deliveries` | party of the path | `GRANT_EXPIRED`, `GRANT_REVOKED` |
| `POST /v1/exchange-requests/{id}/returns` | buyer HE, QA | `REASON_REQUIRED` |
| `POST /v1/change-notices` | supplier QA | `REASON_REQUIRED` |
| `POST /v1/impact-assessments/{id}/close` | buyer HE after QA | `CAPA_DECISION_REQUIRED` |
| `POST /v1/imports`, `POST /v1/imports/{id}/commit` | HE, QA | `DECISIONS_OPEN`, all or nothing |
| `POST /v1/files` | members with the matching right | `TYPE`, `SIZE`, `QUARANTINED` |
| `GET /v1/exports/{register}` | members | own rows, audited |
| `GET /v1/search?q=` | members | filtered by the same policy |

```json
{ "error": { "code": "STALE_APPROVAL", "message": "The application changed after approval.", "target": "APP-…", "currentVersion": 4, "correlationId": "…" } }
```

A record of another company returns `NOT_FOUND`, so that its existence is not revealed.

**Contract tests:** the refusals in `tests/completion.e2e.mjs` and `tests/journeys.e2e.mjs` are the list of cases. Each must exist again as an API test without a browser.

## 4. Migration

1. Export each demo namespace (`D.v02`, `D.tenancy`, `D.registration`, `D.v02.migration`, `D.v095`) as JSON with a hash.
2. Dry run: map to the tables above and report counts, quarantined rows and broken links.
3. A person decides quarantined rows. Nothing is assigned to a default company.
4. Load into an empty database in one transaction per company, with stable IDs. A second run changes nothing.
5. Compare counts, links and snapshot hashes. Rollback: drop the target and repeat from the export.

Demo data is fictional, so a Pilot starts with an empty company and reviewed imports. This procedure is for test tenants.

## 5. Phases

| Phase | Content | Entry condition | Proof to leave |
|---|---|---|---|
| 1 Identity and policy | Sign-in, MFA, membership, policy, database rules | CEO approval of the backend project; facility access rules decided | Every cross-company refusal passes without a browser |
| 2 Records and audit | Applications, approvals, exchange, audit | Phase 1 | Contract tests, restore rehearsal |
| 3 Documents | Quarantine, scan, parser, encrypted store | Retention rules | Malicious-file and access tests |
| 4 Real-data Pilot | One approved company | Security, privacy and halal reviews; incident plan; written CEO approval | Pilot criteria set by the CEO |
| 5 Connectors and AI | Authority systems, AI | Written authorization of each system; data terms | Separate approval each |

No dates or budgets are proposed here.

## 6. Risks

| Risk | Control |
|---|---|
| A company reads another company's record | Two barriers, tests in every build |
| Approval used for changed content | Snapshot hash and version check at filing |
| Repeated call creates duplicates | Idempotency key and unique constraints |
| Harmful upload | Quarantine and isolated parser without network |
| Outdated rule | Rule register with source, version, dates and reviewer |
| Lost data | Tested restore |

## 7. What blocks a real-data Pilot today

Server sign-in and enforcement; database and audit; document pipeline; privacy, security and halal expert reviews; facility access rules; retention rules; written authorization for any authority system; operations and incident handling. Until then: **NO GO**.
