# 17 — Browser Connector architecture, dependency graph, modularization and production design

Status:
- Mode A (in-app simulator): **SIMULATED · IMPLEMENTED · TESTED**.
- Mode B (Chrome MV3 extension PoC): **IMPLEMENTED · TESTED** in real Chromium against the mock portal only.
- Real-world portal integration: **NOT IMPLEMENTED**. It needs a separate legal, regulatory, technical and security decision.

## 1. Components
```
MERANTI app (public/index.html)
 ├─ canonical application  D.v02.applications  ── single source of truth
 ├─ Assistant layer        <script id="meranti-assistant">      Retrieve / Renew / Apply / Sync
 ├─ HDI                    /hdi/parsers.js, /hdi/workflow.js    session kind "import"
 ├─ Connector (Mode A)     /connector/fieldmaps.js  field maps per mock form version (v1, v2)
 │                         /connector/portal.js     MockPortal: the fictional 6-page training form (in-memory state, draft in localStorage "mock-mye-draft")
 │                         /connector/adapter.js    MerantiConnector: package validation + MockPortalAdapter
 │                         /connector/connector-app.js  session kind "connector", 8 steps, transfer records
 │                         /connector/integration.js    Renew/Apply contextual actions, Sync "mock" system
 └─ Modern Light shell     <script id="meranti-modern-light-shell">
Standalone mock portal     /mock-portal/ (index.html + app.js; ?form=v2)
Chrome extension (Mode B)  extension/meranti-connector/  manifest.json · sw.js · content.js · sidepanel.* · adapter.js · fieldmaps.js (byte-identical copies)
```

## 2. Adapter contract (shared by Mode A and Mode B)
`detectPage()` → `readFields()` → `mapFields(pkg)` → `previewChanges()` → `applyApprovedFields(approved)` → `verifyAppliedFields()` → `report()`.

- **Mapping states:** Ready, Missing in MERANTI, Missing in Portal, Different Value, Requires Review, Unsupported Field, Already Matched, Blocked.
- **Outcomes:** Success, Skipped, Failed, Already Matched, Blocked. **Verification:** Verified, Mismatch.
- **Field lookup:** fields are found through the field map of the detected form version. No selector is hard-coded.
- **Repeating rows:** rows are found by their id column, so a second fill never creates duplicates. Rows that exist only in the portal are reported as “Missing in MERANTI” and are never deleted.
- **Overwrites:** an existing different value is overwritten only with an explicit per-field overwrite approval.
- **Interruption:** a stop/interrupt keeps the values already written and records a checkpoint. Resume re-reads the form first.

## 3. Transfer package `meranti-connector-transfer` v1
- **Contents:** `simulated: true`, `packageId`, `application {id, ref, version, snapshot (fnv1a hash of the mapped values), stage}`, `target {system: 'mock-myehalal', formVersion}`, `fields[]` and `rows{products, ingredients, documents}`. A downloaded package also carries `approval {by, at, selected[]}`.
- **Validation** (`validatePackage`) checks:
  - format, version and the `simulated` flag
  - no unknown top-level keys
  - field allowlist; portal-owned fields are refused
  - section and column allowlists
  - value size limits
  - known form version
- **Stale package:** if the canonical application changes after preparation (version or snapshot), approval and fill are refused. The user must prepare again.

## 4. The eight Mode A steps (session kind `connector`)
1. Select application (own organization only; refusals are audited as `CONNECTOR_CROSS_ORG_DENIED`).
2. Prepare mapping.
3. Preview differences.
4. Human approval: Halal Executive only, the application must be “Approved for filing”, and the package must not be stale. Refusals are audited as `CONNECTOR_UNAUTHORIZED` / `CONNECTOR_BLOCKED`.
5. Assisted fill: only the approved fields, written through the form's DOM inputs.
6. Verify: re-read the form.
7. Recover: retry one field, resume from the checkpoint, skip or stop.
8. Save result: a transfer record in `D.v02.assistant.transfers` with `submitted: false`. The audit/application log gets `CONNECTOR_TRANSFER_RECORDED`.

Sample errors can be switched on in the demo:
- existing different values
- invalid expiry
- duplicate ingredient
- portal-only row
- renamed field
- removed field
- read-only field
- interruption after 8 writes
- form v2

## 5. Integration (G5)
| Assistant function | Contextual action | Behaviour |
|---|---|---|
| Retrieve | Import Historical Application from Documents | Opens HDI (see 15) |
| Renew | **Prepare Browser Connector Transfer** (step 4, renewal draft) | Opens the connector on the renewal draft. Preview is allowed. Approval stays blocked until “Approved for filing” (INT-04). |
| Apply | **Preview Mock Portal Form** (step 4, created draft) | Opens the connector on the application. Fill works once it is approved (INT-05). |
| Sync | System “Mock MYeHALAL training form (saved draft)” | **Local simulated reconciliation.** Compares the saved mock draft in this browser with the canonical application through the field map. It reports Matched / Different value / MERANTI only / External simulation only / Failed. It never overwrites MERANTI (BCP-022, INT-06). |
| Home | Tools strip: Open Browser Connector Demo · Activity history | The four cards stay first (FIX-UX-01) |

The four Assistant cards are unchanged. The connector appears as contextual actions and in a tools strip, not as a fifth card.

## 6. Dependency graph of the single-file app (Appendix A-7)
Script order in `public/index.html`. Later layers override earlier global functions with `const base = fn; fn = function(){…}`.
```
vendor/mx-xlsx.js → meranti-core (mxCan, tenancy) → core-journeys → 5 legacy inline scripts (0.7.2 / v02 Halal OS / Connect)
 → v095-preservation-extension → r10-sample-fill → meranti-v010 (UX) → r15-studio → m309-core (effective mxCan/mxStudioTask, nav)
 → core-restore (+ -d) (canonical applications, schemes, approvals) → meranti-assistant → hdi/* → connector/* → modern-light-shell → meranti-init (single render)
```
- **Override count (measured):** 46 `const X = fn; fn = function` overrides across `index.html` + `hdi/` + `connector/`.
- **Most overridden:**
  - `v06AllowedTab` ×4
  - `v02studio`, `v02`, `m309NavSpec` ×3 each
  - `render`, `asView`, `asHome`, `rsReadiness`, `rsDetail`, `r08Next` ×2 each
- **Finding (CONFIRMED):** the effective authorization is the **M309 override** of `mxCan`, not the base function. Reading only the base function misreports defects (see 19 §1).

## 7. Modularization plan (PROPOSED, not executed)
Each step is incremental. Each must keep every suite green and must not rewrite working business logic.
1. Done for new code: HDI and Connector already live in separate files with explicit globals (`MerantiHDI`, `MerantiConnector`, `MerantiConnectorMaps`, `MockPortal`).
2. Extract `meranti-core` + M309 authorization into `/core/authz.js`, folding the override chain into one `mxCan` with the matrix as data.
3. Extract the canonical application model (`rs*`) into `/core/applications.js`. Keep the function names, so callers resolve them unchanged.
4. Extract the Assistant (`as*`) into `/assistant/*.js`.
5. Replace function overrides with explicit hooks (`onRender`, `navSpec` providers) one at a time, removing one override per PR.
6. Introduce ES modules only after step 5. Until then, classic scripts keep the shared top-level `const`/`let` semantics the app relies on.

## 8. Production architecture (design only — Appendix A-10; NOT IMPLEMENTED, no live services)
- **Identity:** OIDC sign-in. Server-side sessions. Memberships per organization, with server-side role checks on every mutation (the browser checks become UX only).
- **Tenancy:** row-level security keyed by organization in PostgreSQL. Every query is scoped by the server, never by a client-sent org id.
- **Transactions:** import, publish and approval run as single database transactions (replacing the browser snapshot/rollback).
- **Files:** uploaded documents go to encrypted object storage (per-tenant keys), get virus/macro scanning, and are parsed in an isolated worker with the same bounds as §16. Only hashes and metadata are stored with the application.
- **Audit:** append-only audit log (hash-chained), written by the server for every state transition.
- **AI retrieval (future):** scoped to the tenant's documents, with no cross-tenant index. No external provider without a separate data-processing approval.
- **Connector:** the extension talks only to the MERANTI API (signed, short-lived transfer packages) and to an **approved** target origin list. Before any real portal, it needs legal/regulatory review, the portal operator's terms, and a security assessment. No session cookies, no credentials, no official submission.

## 9. Extension: install and test
See `extension/meranti-connector/README.md`. The automated check is `BASE=http://localhost:8096/ npm run test:extension`. It loads the unpacked extension into Playwright's Chromium (`launchPersistentContext`, `--load-extension`) and drives the side panel, service worker and content script against `/mock-portal/` (EXT-01…08).
