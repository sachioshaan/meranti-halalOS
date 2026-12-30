# Known Issues and Deferred Scope (r11)

## Simulation-only functions (unchanged by design)

Authentication and email verification · tenant isolation · simulated connectors (MYeHALAL, ERP/QMS, Drive, Dropbox, SharePoint, local files, Connect) · AI Agent Projects (deterministic rules) · certificate issuer recognition · all organizations, people and documents.

## Known limitations

| # | Limitation | Plan |
|---|---|---|
| K01 | PDF and image OCR is switched off in the public demo; those files need manual field entry | Production OCR pipeline (gap G04) |
| K02 | Page/row/sheet provenance is not captured (no PDF/XLSX parsing) | With G04 |
| K03 | Excel (.xlsx) is not accepted; use CSV | UX phase / data onboarding |
| K04 | Only three activation states are set automatically (Workspace Created, Core Activated, Connect Enabled) | G20 |
| K05 | "Approaching expiry" window is not a configurable policy yet | Needs a Product decision (e.g. 90 days) |
| K06 | Seed persona `sachio` is the Platform Demo Operator; there is no Organization Admin persona in the seed data | Add with the UX phase "Team members / roles" |
| K07 | New suppliers have no business relationships, so they cannot receive Connect requests until one exists; relationship invitation is not built | P1 |
| K08 | The legacy Ver.0.6 screens (`D.tasks`, `D.docs`, …) still exist in source and are reachable only through the unified tab map | Consolidate during the UX phase |
| K09 | Old browser data from before r11 with a `new-registrant` session is not migrated; reset or register again | Documented; no customer impact |
| K10 | Requests/deliveries use the original sequence ids (`REQ-1`); only new organizations, users, facilities, tasks and applications use UUID-based ids | Acceptable for the demo |
| K11 | Supplier import of its own product master is not built (`import.stage` for Supplier QA denied) | P1 |
| K12 | Malay localization not started | UX phase (Phase 9) |
| K13 | `'unsafe-inline'` remains in CSP | G07 |

## Deferred to the UX phase (approved order: technical first, then UX)

Task-first dashboard, navigation regrouping, request-centric Connect detail with timeline, readiness checklist UI across applications, documents & certificates view with computed validity, data onboarding wizard (Choose source → Detected columns → Resolve issues → Confirm → Next tasks), contextual AI quick questions, Bahasa Melayu, WCAG 2.2 AA audit, mobile layout review.

## P1 items from the correction prompt not done in r11

Agent chat links into operational records; connector "re-sync" simulation; centralized translation keys; a demo "Platform Operator" console separated from business navigation.


---

## Ver.0.10.0 candidate (r14) update — 2026-12-07

New or still open:
* The demo is open without a password by CEO decision (2026-12-07); anyone with the URL can view it, so it must stay synthetic. Setting `DEMO_PASSWORD` (+ `DEMO_COOKIE_SECRET`) turns the signed gate back on.
* Bahasa Melayu: 349 dictionary entries, machine-drafted, **not verified**. On the audited core screens about 100 strings still fall back to English (`tests/results/v010-i18n-ms-missing.json`).
* Scheme applicability summaries and the application readiness checklist are proposals: VALIDATION REQUIRED.
* `v02CreateRequest` still allows only the Halal Executive although `request.create` in the matrix also lists Procurement (pre-existing inconsistency: the request form stays HE-only).
* Pre-r12 wrapper chains (login, r08*, r09*, v06*, resetDemo, render) remain; documented in ADR-001.
* Rate limiting is per serverless instance.
* Usability KPIs (task success, SUS, unassisted completion, language coverage by users): **not measured** — no user testing in this release.
* PR #1 (Onboarding Studio) remains unmerged; only its XLSX/ZIP reader was reused.
