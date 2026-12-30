# 06 · Track B — backend readiness design (B01–B15)

Status: **design only**. Nothing here is implemented as a live service; no cloud resources, credentials, IAM or security settings were created or changed. The current demo enforces everything in the browser (localStorage + client-side checks) and **must not** be used with real customer data. Real-data Pilot: **NO GO** until the controls below exist server-side and are independently verified.

## B01 Target architecture and trust boundaries

```
Browser (Next/static UI, no secrets)
   │  TLS, session cookie (HttpOnly, SameSite), CSRF token
   ▼
API gateway / BFF ──► Policy enforcement point (authN + RBAC/ABAC, tenant + facility scope, deny by default)
   ▼
Domain services: Organizations & Membership · Applications · Evidence & Certificates · Connect (request/grant/delivery)
                 · Imports (staging/review/publish) · Tasks & Notifications · Audit
   ▼                         ▼                                ▼
Transactional DB (Postgres, RLS)   Object storage (encrypted, per-tenant prefixes)   Append-only audit store
   ▲
Isolated workers: file parsing (bounded, no network), connector adapters (outbound allow-list), scheduled expiry jobs
```
Environments: dev / preview (synthetic only) / pilot / production, separate databases, keys and storage; no production data in preview.

## B02–B03 Data model (canonical entities)

| Entity | Key fields | Existing demo source | Planned |
|---|---|---|---|
| Organization (legal entity) | id, legalName, type, country | `v02().orgs`, `D.tenancy.organizations` | single table; merge the two demo stores |
| Facility / premise | id, orgId, type, schemes[] | `rsFacilities`, tenancy facilities | yes |
| User, Membership | userId, orgId, facilityIds[], role, status (active/moved/revoked) | `D.tenancy.memberships` | yes; personnel qualification separate from access role |
| Material version, Original manufacturer | materialId, version, maker/site, processing-aid flag | ingredients/products | maker identity distinct from supplier (HOP-002) |
| Certificate | issuer, recognition (jurisdiction/scheme/period), scope (SKU/site), validity, version, supersededBy | cert rows | yes; recognition table separate |
| Product/SKU, BOM version | sku, bomVersion, lines → material versions | `d.bom` | immutable versions |
| Application | type (new/renewal/amendment), facility, scheme, internalStage, externalStatus (separate) | `D.v02.applications` | yes |
| Evidence item / document version | hash, source, provenance, reviewer, decision | HDI, intake | object-store reference |
| Connect request / grant / delivery | recipient, item, version, expiry, revocation | `v02().requests/grants` | yes |
| Task, CAPA | owner role/org, due (official vs internal), evidence, effectiveness | tasks, impacts | yes |
| Rule source (HOP-001) | jurisdiction, authority, scheme, clause, version, effective dates, kind, verification status | none | planned registry; unknown stays unknown |
| Audit event | actor, org, facility, action, target, policy version, outcome, correlationId | `v02().audit` | append-only |

Invariants: every record has exactly one owning organization (and facility where applicable); cross-org visibility only through an explicit grant for an exact version; historical/imported status is never "currently valid"; approvals are bound to the version they approved. Legacy mapping: one migration script per demo namespace (D.tenancy, D.v02, D.registration, D.v02.migration, D.v095) into the canonical schema with a dry-run report. No second database.

## B04–B06 Identity, sessions, authorization, tenant isolation
- OIDC identity provider, MFA for HE/QA/Admin, session expiry + server-side revocation, re-authentication for approvals.
- Authorization = membership (active) × role × action × target organization/facility × relationship/grant. Port `MX_MATRIX` as the starting policy table, unknown action = deny.
- Isolation: Postgres Row-Level Security keyed on organization; storage prefixes per org; search indexes filtered by the same policy; AI retrieval only over authorized records.
- Test plan: cross-tenant read/write, moved/revoked membership, expired grant, forged org id, direct API calls without UI.

## B07 Files and evidence storage
Encrypted object storage; signed short-lived URLs; size/type/signature (magic-byte) validation; quarantine → malware scan → isolated parser (no network, CPU/memory/time limits, zip-bomb bounds as in `public/hdi/parsers.js` LIMITS); hash stored; retention/deletion policy; re-verification of the stored source against its hash.

## B08–B09 API, errors, transactions
REST/JSON with typed error codes (`DENIED`, `VALIDATION`, `CONFLICT`, `STALE_APPROVAL`, `NOT_FOUND`); idempotency keys on create/commit/transfer bound to (org, operation, target); optimistic concurrency (record version); multi-record operations (HDI commit, publish) in one DB transaction or a compensating saga with recorded steps. State-transition tables generated from the current demo state machine. Mock adapters with the same interface keep the demo working.

## B10 AI (future)
Permission-aware retrieval, cited provenance, prompt-injection defences (treat documents as data), bounded tool use, human approval before any record change, vendor data-processing terms. Current Assistant is rule-based; nothing here is implemented.

## B11 Audit and decision trace
Append-only, hash-chained events; actor/org/facility/time/action/scope/source/policy version/decision/outcome/correlation id/retry count; export for auditors.

## B12 External integrations
Contracts and field mappings per authority system, permission/terms checklist, preview → draft → final submission as **separate** human-approved steps (proposal only; current guard blocks transfer before *Approved for filing*). No portal automation without written authorization.

## B13 Security operations
Threat model (STRIDE per boundary); CSP: move remaining inline scripts to external files step by step, then nonces/hashes, then remove `unsafe-inline` (this pass added no inline code); monitoring and alerting without customer data in logs; incident runbook; backups with tested restore; proposed RPO 24 h / RTO 8 h for Pilot (to be approved); dependency and file-security tests in CI.

## B14 Override inventory and extraction order
Measured on bc468bb: 613 declared functions in `public/index.html`; **44 names reassigned 72 times** inline (top: `v06AllowedTab` ×6, `v02studio` ×6, `r08Flow` ×4, `v02` ×4, `m309NavSpec` ×4); 9 more in `public/hdi/workflow.js` and `public/connector/integration.js`; 14 wrapped by `public/client-ready/cr.js`. Extraction order: (1) authorization (`mxCan`, `v02Act`, `v06AllowedTab`) behind one facade with tripwire tests; (2) approvals/state transitions; (3) imports (staging/review/publish); (4) Connect exchange; (5) UI shell. Each step keeps the existing test suites green.

## B15 Migration and cutover
Phases: P1 API facades with mock adapters (demo unchanged) → P2 server DB + auth for a synthetic Pilot tenant → P3 evidence storage + audit → P4 real-data Pilot after CEO/security/regulatory approval. Migration from localStorage: export JSON per namespace → validate against schema → import into staging DB → reconciliation report → rollback = keep the export and re-import. Environment-specific acceptance tests per phase.
