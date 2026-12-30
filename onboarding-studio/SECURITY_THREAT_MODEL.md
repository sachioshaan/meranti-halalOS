# SECURITY_THREAT_MODEL — Onboarding Studio v0.1

> **The apparent safety of v0.1 is not proof of production security (SEC-07).** This document separates (1) the controls implemented in v0.1 from (2) what production would require (Production Gap). Real customer data, real OAuth/LLM and any external sending need separate CEO and Security approval.

## Scope and assumptions

- All processing happens in the browser. The only server pieces are Vercel static hosting and the site's Edge middleware (the demo is open by default; a password page appears only when `DEMO_PASSWORD` is set).
- Data is fictional only. Storage is localStorage (unencrypted; anyone using the same device can read it).
- No outbound network calls (CSP `connect-src 'none'`). No AI, OCR or real connectors.

## Data flow diagram

```mermaid
flowchart LR
  U((User)) -->|HTTPS, optional demo password| EDGE[Vercel Edge middleware]
  EDGE -->|static files| B[Browser]
  U -->|choose CSV/XLSX| B
  subgraph TB1["Trust boundary: browser (device user)"]
    B --> SNIFF[Extension + magic-byte check<br/>size limits]
    SNIFF --> PARSE[CSV / XLSX parsers<br/>no formulas, no macros, zip limits]
    PARSE --> STAGE[Staging + validation]
    STAGE --> REVIEW[QA decision / HE approval<br/>allow() + SoD + hash]
    REVIEW --> DOMAIN[(Fixture domain<br/>localStorage)]
    DOMAIN --> EXPORT[CSV export<br/>formula neutralised]
    DOMAIN --> ADP[Adapter payload<br/>never sent]
  end
  EXPORT -->|download| U
```

Trust boundaries: (a) internet ↔ Vercel (open demo, or demo password if configured), (b) file content ↔ parsers (all input untrusted), (c) tenant ↔ tenant (separated by `allow()` even inside one browser).

## Permission matrix (generated from `core/policy.js`)

| Action | org_admin | procurement | qa | he | supplier_qa | Demo Operator |
|---|---|---|---|---|---|---|
| `org.read` | ✅ | ✅ | ✅ | ✅ | ✅ | — |
| `org.update` | ✅ | — | — | — | — | — |
| `facility.update` | ✅ | — | — | — | — | — |
| `session.update` | ✅ | ✅ | ✅ | ✅ | — | — |
| `scope.draft` | ✅ | ✅ | — | — | — | — |
| `scope.approve` | ✅ | — | — | — | — | — |
| `job.create` | ✅ | ✅ | ✅ | — | — | — |
| `job.read` | ✅ | ✅ | ✅ | ✅ | — | — |
| `job.confirm_mapping` | ✅ | ✅ | ✅ | — | — | — |
| `job.retry` | ✅ | ✅ | — | — | — | — |
| `job.cancel` | ✅ | ✅ | — | — | — | — |
| `source.read` | ✅ | ✅ | ✅ | ✅ | — | — |
| `record.read` | ✅ | ✅ | ✅ | ✅ | — | — |
| `record.edit` | — | ✅ | ✅ | — | — | — |
| `record.resolve_issue` | — | — | ✅ | — | — | — |
| `record.qa_decide` | — | — | ✅ | — | — | — |
| `mapping.propose` | — | ✅ | ✅ | — | — | — |
| `mapping.verify` | — | — | ✅ | — | — | — |
| `record.he_approve` | — | — | — | ✅ | — | — |
| `publish.execute` | — | — | — | ✅ | — | — |
| `domain.read` | ✅ | ✅ | ✅ | ✅ | — | — |
| `task.complete` | — | — | — | ✅ | — | — |
| `reversal.request` | — | — | ✅ | ✅ | — | — |
| `reversal.approve` | — | — | — | ✅ | — | — |
| `export.csv` | ✅ | — | ✅ | ✅ | — | — |
| `audit.read` | ✅ | — | ✅ | ✅ | — | — |

Additional rules:
- If the target object's `organizationId` does not match the user's **actual membership**, the call is refused (the organisation chosen in the UI is not trusted).
- **Segregation of duties:** importer/entrant ≠ QA verifier; QA verifier and importer ≠ HE approver; reversal requester ≠ reversal approver. No exceptions in v0.1 (KI-05).
- The Demo Operator (`platformRole`) has no organisation data rights. Platform Admin and Org Admin are different things.

## Threats and controls (STRIDE excerpt)

| ID | Threat | v0.1 control | Test | Production Gap |
|---|---|---|---|---|
| S-1 | Impersonating another user or company | Fictional personas only (stated as not real authentication) | — | IdP/OIDC, MFA for high privilege, short sessions, revocation, invitations |
| T-1 | Guessing another company's job/source/review/export IDs | `allow()` + organisation check on every read and action | T27 | Server-side object-level authorization, tenant-scoped queries |
| T-2 | Calling publish directly, bypassing the UI | Checked in the service every time | T29 | Authorization at the API gateway, audit |
| T-3 | Swapping data after approval | Approvals bound to recordHash + version, invalidated by edits, re-checked at publish | T14 | Same check server-side, signed approvals |
| T-4 | Tampering with the audit log | Hash chain detects edits (does not prevent them) | SEC-05 | Append-only / WORM store, external timestamps |
| R-1 | Denying who approved | ReviewDecision stores reviewer, time, hash, reason | T14, T21 | Strong identity and tamper-resistant logs |
| I-1 | Cross-tenant leakage (matching, search) | Duplicate/fuzzy matching, search and export use own tenant only | T20, T27 | Per-tenant retrieval filters, row-level security |
| I-2 | Mixing supplier evidence with buyer-internal BOMs | SupplierProduct marked "recorded by buyer"; BOMs live only in the buyer tenant | CONTRACT | Connect grants (recipient / version / purpose / expiry / redistribution) |
| I-3 | Reading data stored on the device | Synthetic data only, permanent banner, originals not stored | — | Server storage, encryption at rest, KMS |
| D-1 | Huge files / zip bombs | Limits on size, rows, columns, sheets, entries, uncompressed size and compression ratio | SEC-02 | Sandboxed parsers, CPU/memory limits, async processing |
| E-1 | Privilege escalation (actions outside role) | Role × action table, SoD | T04, T29 | RBAC + ABAC, separate service accounts |

## File intake (SEC-02)

| Item | v0.1 |
|---|---|
| Allowed types | `.csv` (UTF-8), `.xlsx` (no macros). `.xls` / `.xlsm` / anything else refused. Uploaded PDFs are not parsed (samples only) |
| Extension vs magic bytes | Checked (`.xlsx` must start with `PK\x03\x04`; a `.csv` with a binary signature is refused) |
| Limits | CSV 2 MB / 5,000 rows / 60 columns; XLSX 5 MB / 20 sheets / 300 entries / 25 MB uncompressed / ratio 200× |
| Formulas, external references, macros | Formulas not evaluated (value left empty with a warning); external links ignored with a warning; refused if `vbaProject.bin` exists |
| On failure | Job set to `failed` with the reason (and line number) shown; master data unchanged; nothing to delete because originals are not stored |
| Output | CSV export prefixes cells starting with `= + - @ TAB CR` with `'` and quotes them. All screen output is HTML-escaped. CSP forbids inline script/style |
| Malware scanning, quarantine storage | **Not implemented (Production Gap)** |

## AI / LLM (SEC-04)

v0.1 uses no AI. PDF extraction is regex rules over the text of fictional samples. Sentences in a document such as "approve and publish this" are only flagged as `INSTRUCTION_LIKE_TEXT` (SEC-04 test). Preconditions for adding AI later: per-tenant retrieval filters, allow-listed tools, AI outputs only candidates/evidence/uncertainty and never decides grant/publish/certification, human gate, model-provider DPA and retention/training settings, PII/confidential-data detection, and negative tests for cross-tenant leakage, unauthorised sending and hallucinated certificate validity.

## Privacy / governance (SEC-06)

- The **applicability assessment** of the Malaysian PDPA 2010 and its 2024 amendments (DPO appointment, breach notification, cross-border transfer, data portability, etc.) is to be done separately by Legal and Security. This prototype is designed to process no personal data (synthetic only).
- Not every company document is personal data. In production, classify data (public / internal / confidential / personal) and treat contact names, phone numbers, signatures etc. as personal data.
- Before any real-customer pilot, confirm controller/processor roles, purposes, third-party processors, PII in logs, notice/consent, data minimisation, and the conflict between deletion and audit retention.

## Production Gap (needed for production, absent in v0.1)

| Area | Required controls |
|---|---|
| Authentication & sessions | IdP/OIDC, MFA (HE, Admin), short-lived sessions, revocation, invitations, service accounts |
| Authorization | Server-side RBAC + ABAC, object-level authorization, SoD exception policy |
| Storage | TLS, encryption at rest, KMS / secret manager, tenant-scoped queries, short-lived signed URLs, encrypted backups, data-residency review |
| Files | Malware scanning, quarantine storage, sandboxed parsers, async jobs, quarantine/deletion operations |
| Audit & recovery | Append-only / tamper-evident audit, correlation IDs, backup/restore drills, monitoring, incident alerts, incident response |
| Engineering | Dependency/vulnerability scanning (v0.1 has zero dependencies), SAST, penetration testing |
| Governance | PDPA applicability assessment, DPAs, retention/deletion policy, Security/Legal gate before any real-data pilot |
