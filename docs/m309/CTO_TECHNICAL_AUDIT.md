# M309 — CTO Technical Audit, Architecture and Security Findings

Baseline: `309541e` (main, production at time of audit). Candidate branch: `claude/m309-integrated-1796652842`.
Scope: browser-only synthetic demo (`public/index.html`, `middleware.js`, `vercel.json`). Nothing here is a production
security claim. Inspection methods: code reading (CR), executed automated test (TEST), manual browser run (MAN).

## 1. Baseline verification (M309-01)

Environment: Node v22, Playwright Chromium (pre-installed), local server `tests/serve.mjs` applying the `vercel.json` CSP.

| Suite | Command | Baseline 309541e |
|---|---|---|
| Middleware gate | `npm run test:gate` | 33 / 33 |
| Regression | `npm run test:regression` (port 8095) | 95 / 95 |
| v0.10 acceptance | `npm run test:v010` | 82 / 82 |
| Studio-in-onboarding | `npm run test:studio` (port 8096) | 15 / 15 |
| Onboarding Studio unit | `npm run test:onboarding` | 39 / 39 |
| Onboarding Studio e2e | `node onboarding-studio/scripts/e2e.mjs` | 17 / 17 |

No baseline failures. Final-SHA results are in `FINAL_REPORT_JA.md`.

## 2. Architecture and domain ownership (current state)

One static HTML file (~540 KB) with 14 inline `<script>` blocks loaded in order. Later layers change behaviour by
reassigning globals ("wrappers"); `meranti-init` performs the single first render.

```
meranti-core ──► (mxCan, MX_MATRIX, tenancy D.tenancy, MX_BUILD)
   │
legacy app (Ver.0.7 base, nav/screens/render) ─► v02 store (Halal OS + Connect workflow, D.v02)
   │                                   └─► v07 migration model (D.v02.migration: jobs, drafts)
r08 registration (D.registration) ─► r09 document intake ─► v095 preservation (connected sources, agents)
   │
meranti-v010 (r14 UX: mxNav, dashboard, mxWorkItems, certificates, i18n MS_DICT)
   │
meranti-r15-studio (5-stage onboarding, Studio discover/classify/relate/publish, first business action)
   │
meranti-m309-core (deny-by-default authz, mutation guards, canonical IA, Data Management, Food Premises org)
   │
meranti-init (single render)
```

Persistence: one localStorage key `ai-halal-v06-data` (historical identifier, kept to avoid breaking saved demo state).

Domain ownership (authoritative store → consumers):

| Domain | Authority | Main consumers |
|---|---|---|
| Identity / membership | `D.tenancy.memberships` via `mxMembership` | `mxCan`, `v02Act`, nav, home org |
| Organizations | `v02().orgs` (+ `mxOrgKind`) | nav, matrices, Connect |
| Halal OS records (ingredients, BOM, applications, documents) | `v02()` | Halal Operations screens, impact |
| Connect (relationships, requests, grants, delivery) | `v02().requests / grants / invitations` | Connect screens, tasks |
| Imports | `v02().migration` (`v07Model`) | Imports, Review Inbox, Import History, Studio |
| Shared tasks | deterministic projection `mxWorkItems()` | Dashboard, Shared tasks |
| Audit | `v02().audit` (capped at 130 entries) | Notifications & activity, Import History |

## 3. Dependency graph, override inventory and modularization plan (M309-11)

Static scan of the final candidate: 447 function declarations; 28 globals reassigned by later layers; 6 names declared
twice (later declaration wins: `audit`, `v03VisibleRequest`, `v02CheckMapping`, `v02Qa`, `v02Close`, `v04ChangeBOM`).

Override inventory (name × number of reassignments, first line in candidate file):
`r08Flow` ×3, `resetDemo` ×2, `render` ×2, `login` ×2, `r08Next` ×2, `v06AllowedTab` ×2, and ×1: `changeCapa`,
`v06HomeOrg`, `loginScreen`, `r08Back`, `r08Skip`, `r08Provision`, `r071Resume`, `r09Documents`, `r09UseDocument`,
`v05Home`, `v02TabButtons`, `mxStageLabel`, `mxCan`, `v02Act`, `mxStudioPublishAll`, `mxStudioTask`, `v02`, `mxT`,
`mxNav`, `v02studio`, `head`, `mxWorkItems`; plus `m309Wrap` guards on `r09EditRow`, `r09UseDocument`, `mxSetClassification`.

Known coupling hazard (CONFIRMED, CR+TEST): `const screens={v02studio,...}` captures the function reference, so a later
reassignment of `v02studio` is ignored unless `screens.v02studio` is updated too. M309 does this explicitly.

Incremental extraction plan (PROPOSED — no rewrite in this release):
1. Freeze the override order: one registry `MX.hooks` with named extension points (render, nav, authz) instead of reassignment.
2. Extract pure modules first (no DOM): `authz` (MX_MATRIX, mxCan), `tenancy`, `dates/validation`, `tasks projection`. Unit-test in Node.
3. Extract stores behind accessors (`v02`, `v07Model`, `r08`) with a schema version and explicit migrations.
4. Move views per canonical domain (Halal Operations, Connect, Data Management) into ES modules; keep one router.
5. Remove dead legacy screens only with dependency evidence (screen map + test coverage), one domain at a time.
Safe boundaries: `meranti-core` and `meranti-m309-core` have no DOM dependency except `v02Fail` toasts.

## 4. Security and permission findings (M309-02/03, M309-12)

| ID | Finding | Evidence | Status |
|---|---|---|---|
| SEC-F1 | `mxCan` allowed unknown action keys when `MX_MATRIX[action]` was undefined (roles check skipped) | CONFIRMED (CR) | IMPLEMENTED fix: deny unknown/malformed/missing actions and unknown orgs — TESTED (SEC-01/02) |
| SEC-F2 | `v02Act` used the persona's global role label, not the membership role in the acting org | CONFIRMED (CR) | IMPLEMENTED: membership role only; non-members denied and audited — TESTED (SEC-04, D04) |
| SEC-F3 | Onboarding row edit / document use / classification mutated state without authorization | CONFIRMED (CR) | IMPLEMENTED: `import.stage` guard, publish-all needs `record.publish` — TESTED (SEC-05, ST-xx) |
| SEC-F4 | Hidden tabs reachable by setting `v02().tab` | POTENTIAL RISK (CR) | IMPLEMENTED: tab access derived from the navigation spec — TESTED (IA-05, DATA-04) |
| SEC-F5 | All authorization is client-side; anyone can edit JS/localStorage | CONFIRMED (by design) | NOT IMPLEMENTED (needs server) — production blocker |
| SEC-F6 | CSP allows `'unsafe-inline'` scripts/styles (single-file app) | CONFIRMED (CR) | DEFERRED until module extraction (nonce/hash CSP) |
| SEC-F7 | Rendering uses string templates; escaping relies on `X()` (521 call sites) | POTENTIAL RISK (CR) | Malicious-input cases covered by existing tests (regression F group, v0.10 SCN-G); full audit DEFERRED |
| SEC-F8 | CSV upload: extension check + 200 KB limit; PDF/images go to manual intake; no MIME sniffing | CONFIRMED (CR) | SIMULATED; server-side content validation required for production |
| SEC-F9 | No external transfer: `connect-src 'self'`, OCR CDN disabled | TESTED (existing CSP tests) | IMPLEMENTED |
| SEC-F10 | Access policy: demo is open without password by CEO decision; gate re-enables with env vars | APPROVED decision | unchanged |

## 5. Data integrity and state machine findings (M309-04/05)

| ID | Finding | Evidence | Status |
|---|---|---|---|
| DATA-F1 | First task could be completed with zero certificates (empty checklist counted as "all checked") | CONFIRMED (TEST at baseline) | IMPLEMENTED: zero-certificate path offers real alternatives; task requires ≥1 published certificate with number + ISO expiry — TESTED (ACT-01..03) |
| DATA-F2 | Repeated "complete" wrote duplicate audit events | CONFIRMED (CR) | IMPLEMENTED idempotency — TESTED (ST-11b) |
| DATA-F3 | Publish requires human verification and stale-review detection (signature) | TESTED (C-group) | preserved |
| DATA-F4 | Rollback refuses ingredients referenced by BOM | TESTED | preserved |
| DATA-F5 | Food Premises personas were members of the manufacturer org (IA-11) | CONFIRMED (CR) | IMPLEMENTED: org `PREM-A`; old membership kept with status `moved` — TESTED (IA-08, FLOW-02) |
| DATA-F6 | Audit log capped at 130 entries (oldest dropped) | CONFIRMED (CR) | DEFERRED: append-only server log required; Import History also reads durable jobs/rows |

## 6. Technical gap register

| Gap | Severity | Location | Remediation | Residual risk |
|---|---|---|---|---|
| Client-side only authz | Critical (production) | `mxCan`, `v02Act` | Server policy engine, signed sessions | Demo only — acceptable |
| No real tenancy isolation | Critical (production) | localStorage single key | DB with org-scoped rows + RLS | Demo only |
| Global override chain | High (maintainability) | 28 reassigned globals | Plan §3 | Regressions when adding layers; mitigated by 5 e2e suites |
| `unsafe-inline` CSP | Medium | `vercel.json` | Module build + nonce CSP | Low (no user-generated remote content) |
| Audit cap | Medium | `v02Audit` | Append-only store | Import History keeps durable job data |
| Malay translation not verified by a native reviewer | Medium | `MS_DICT` | Native review | VALIDATION REQUIRED |
| Scheme applicability (MPPHM/MYeHALAL) | High (regulatory) | application checklists | Expert validation | VALIDATION REQUIRED |

## 7. Future production architecture (design only — not implemented)

- Identity: OIDC provider, short-lived sessions, MFA for Halal Executive/Organization Admin.
- Tenancy: Postgres with `organization_id` on every row and row-level security; memberships table is the only source of roles.
- Authorization: server-side policy (same action keys as `MX_MATRIX`, deny by default), evaluated per request; UI uses it only for display.
- Transactions: publish/rollback/grant as single DB transactions with optimistic version checks (replaces review signatures).
- Files: encrypted object storage, per-org keys, malware scan + MIME sniffing, signed short-lived URLs; Grants reference document versions.
- Audit: append-only, hash-chained event log; no truncation; export for auditors.
- AI: retrieval scoped to the acting organization and active Grants only; no cross-tenant embeddings; human approval for any write.
- Blockers before production: all of the above, plus legal review of data processing (PDPA), scheme validation and penetration test.

## 8. CTO decision — standalone `/onboarding/` (M309-08)

Evidence: `public/onboarding/` is not linked from the main app since r15 (CR: no `/onboarding/` reference in `index.html`);
its own tests (`test:onboarding` 39 unit, e2e 17) still pass; the main onboarding contains the Studio process.
Decision (PROPOSED, CEO approval pending): keep the route deployed but unlinked as a reference prototype for this release;
remove it in a later PR once the CEO confirms the main five-stage onboarding replaces it. No deletion in M309.
