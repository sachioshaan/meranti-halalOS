# ARCHITECTURE — Onboarding Studio v0.1

## Overview

```mermaid
flowchart LR
  subgraph Browser["Browser (all processing happens here)"]
    UI["UI, 8 screens<br/>js/ui/app.js + i18n.js"]
    POL["Policy<br/>core/policy.js allow()"]
    SVC["Domain Service<br/>core/service.js"]
    PAR["Parsers<br/>csv.js / zip.js / xlsx.js"]
    STO[("localStorage<br/>meranti.onboardingStudio.v0_1")]
    FIX["Fixture Domain<br/>st.domain"]
    ADP["Adapter (output only)<br/>core/adapter.js"]
  end
  Vercel["Vercel Edge middleware<br/>optional demo password"] --> UI
  UI -->|commands| SVC
  UI -->|can show?| POL
  SVC -->|checked every call| POL
  SVC --> PAR
  SVC --> FIX
  SVC --> STO
  FIX --> ADP
  ADP -.->|not sent in v0.1| Main["MERANTI main app (future, separate approval)"]
```

- **No build, no dependencies:** plain ES modules. The domain layer (`core/`) has no DOM dependency and is imported directly by the Node tests.
- **The UI holds no business logic:** every state change goes through a `service.js` command. Each command calls `allow()` and writes an audit event (denials included).
- **Injectable clock** (`ctx.now`) keeps tests reproducible (T30).

## Data layers (Raw / Parsed / Staged / Published kept apart)

| Layer | Stored | Not stored |
|---|---|---|
| Raw | Nothing (original files are not kept; hash only) | The file itself |
| Parsed | `sourceRecords` (values per row / page) | — |
| Staged | `stagedRecords` (candidates with version, hash, provenance, issues, decisions) | — |
| Published | `domain.*` (fixture domain, versioned with history) | Writes to the main store |

## ERD

```mermaid
erDiagram
  Organization ||--o{ Facility : has
  Organization ||--o{ Membership : has
  User ||--o{ Membership : holds
  Organization ||--|| OnboardingSession : tracks
  Organization ||--o{ ImportJob : owns
  ImportJob ||--o| SourceFile : "sourceFileRef (hash only)"
  ImportJob ||--o{ SourceRecord : "row / page"
  ImportJob ||--o{ StagedRecord : stages
  StagedRecord }o--o{ SourceRecord : provenance
  StagedRecord ||--o{ ValidationIssue : has
  StagedRecord ||--o{ ReviewDecision : "qa_verify / he_approve (hash-bound)"
  ImportJob ||--o{ PublishRun : publishes
  StagedRecord ||--o| PublishedEntity : "publishedEntityId"
  Supplier ||--o{ SupplierProduct : supplies
  SupplierProduct ||--o{ Certificate : "evidence for"
  Certificate ||--|| DocumentVersion : "current version"
  SupplierProduct ||--o{ BuyerIngredient : "used as"
  BuyerIngredient ||--o{ BOMLink : "in"
  SKU ||--o{ BOMLink : contains
  SKU }o--o{ Application : "listed in"
  PublishedEntity ||--o{ ChangeEvent : versions
  ChangeEvent ||--o| Task : "sourceEventId (1:1)"
  PublishedEntity ||--o{ Reversal : "requested / approved"
  Organization ||--o{ AuditEvent : "hash chain"
```

`PublishedEntity` stands for Supplier / SupplierProduct / Certificate / BuyerIngredient / BOMLink. All carry `organizationId`, `version`, `status (active | reversal_requested | reversed)`, `history[]` and `sourceRef`.

## State transitions

**Import Job** (an aggregate, independent of record states): `created → uploaded → parsing → parsed → staged → needs_review → ready_to_publish → published | partially_published`; exceptions `failed | cancelled | superseded`.

**Record:** `staged → validation_pending → needs_correction | needs_human_review → qa_verified → he_approved → published`; side branches `rejected | deferred | merged | cancelled`. Editing or reopening returns it to `validation_pending`; earlier QA/HE decisions are marked `invalidatedAt` (never deleted).

**Published Entity:** `active → (revision) active v+1` / `active → reversal_requested → reversed` (history kept, compensating ChangeEvent). Re-importing something that matches a reversed entity raises `MATCHES_REVERSED` → QA confirmation → back to `active` as a new version.

## Publish algorithm (transaction-equivalent)

1. Collect HE-approved records and split them into **dependency groups** by normalised supplier name.
2. Snapshot each group, then write in order `supplier → supplier_product → certificate → buyer_ingredient → bom_link`.
3. Re-check every record: QA/HE decisions not invalidated, both hashes equal the current recordHash, no blocking issues, dependencies published. Records that fail are **held** with a recorded reason.
4. An exception while writing restores that group's snapshot only (other groups stay committed). The job becomes `partially_published` and the same action retries it.
5. If the `idempotencyKey` matches an earlier publish run, its result is returned unchanged. Already-published records are never republished. Tasks are unique per `sourceEventId`.

## ADRs (Architecture Decision Records)

| ID | Decision | Why | Alternative |
|---|---|---|---|
| ADR-01 | Host at `/onboarding` in the existing `meranti-demo` repository | Reuses the existing site settings and Vercel setup; no effect on 0.9.5 (chosen by Ryo) | New repository |
| ADR-02 | No-build ES modules, zero dependencies | Minimises supply-chain risk and upkeep; allows a strict CSP | React/Vite |
| ADR-03 | In-house CSV/XLSX parsers | To guarantee no formula evaluation, macro refusal and decompression limits ourselves; scope limited to what v0.1 needs | SheetJS etc. |
| ADR-04 | State in browser localStorage only | Change request: prototype, synthetic data only. No server means no path for real data to flow in | Server database |
| ADR-05 | One central `allow()` used by both UI and service | Display and execution can never disagree; direct calls are refused too (T29) | UI tab hiding |
| ADR-06 | No automatic merge (a person decides even on normalised-name matches) | Change request §1.2, §5.4: a certificate number alone never proves identity | Auto-merge on normalised match |
| ADR-07 | Reference records (supplier / product / ingredient / BOM) collapse only when **all values are identical**; certificates never collapse | Ledgers repeat the same supplier on many rows; certificates are evidence and are reviewed one by one | Every row a separate record |
| ADR-08 | Dependency group = supplier | Dependencies (supplier → product → cert/ingredient → BOM) close under a supplier | Whole-job atomicity |
| ADR-09 | Unknown ≠ No Impact; QA confirms BOM coverage per SKU explicitly | §6.3-3 | Zero SKUs means no impact |
| ADR-10 | Audit log is a hash chain (detection only) | Tamper-proofing is impossible in a browser; detect and state that it is not an official audit | — |

## Future (design notes for P1 and later)

- Supplier QA: put the supplier tenant in `SupplierProduct.ownerOrganizationId`; share through Connect only via explicit grants naming recipient / version / purpose / expiry / redistribution. Buyer BOMs are never shown to suppliers.
- Distributor / OEM / Food Premises: reuse the same Staging → Review → Publish flow and add entity types and required fields (`REQUIRED` in `mapping.js`).
- Main-app integration: a main-app adapter consumes `DOMAIN_CONTRACT.schema.json` and uses `idempotencyKey` to avoid applying an event twice. Integration is a separate project with separate approval.
