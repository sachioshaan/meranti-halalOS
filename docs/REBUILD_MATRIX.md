# Keep / Replace / Rebuild Matrix (task T0.2)

Basis: `ARCHITECTURE_CURRENT.md` and decision D-01 (Option B: keep UI and flows, rebuild the code in vertical slices). For review by Ryo and Chio. Nothing here is built yet.

Legend: **KEEP** as is (copy or import as data/assets), **PORT** convert to typed modules with the same behaviour, **REPLACE** new implementation, **REBUILD** new implementation of the same screens and flows.

| Area | Current | Action | Notes |
|---|---|---|---|
| Visual design (CSS, tokens, brand SVGs) | `cr.css`, `cx.css`, `v23.css`, `v26.css`, `regulatory.css`, `portal.css`, inline CSS, `public/brand/` | **PORT** | Consolidate into design tokens. Same look. Brand assets only as supplied. |
| Copy and i18n (EN/BM/JP) | `i18n-ms.js`, `v26-i18n.js`, inline strings, Studio `i18n.js` | **PORT** | Move to message catalogues with a CI missing-string check (T5.2). Strings are not rewritten. |
| Screens and flows (24 OS, 12 Connect, application workspace, dashboards) | inline scripts in `index.html` | **REBUILD** | Typed components, one slice at a time. Behaviour must match the existing tests and journeys. |
| Business state `D` | one global object in `localStorage` | **REPLACE** | Supabase tables with RLS (C1 in the work plan). A repository layer replaces direct `D` access. |
| Identity and permissions | 13 personas, browser role checks | **REPLACE** | Supabase Auth, `memberships`, `role_permissions`, `has_permission()`. Personas become seeded users. `PERMISSION_MATRIX.md` is the input. |
| Connect sharing and grants | `D.v02` grants/deliveries in browser | **REPLACE** | Published versions plus a deterministic policy function (TSD ADR-013, ADR-015). RLS is not loosened for sharing. |
| Regulatory and industry records (SC01 to SC09) | `public/regulatory/*` | **PORT** as data | Move rules into `regulatory_requirements` rows versioned by effective date. All `VALIDATION REQUIRED`. |
| Historical data import (parsers, workflow) | `public/hdi/*`, `vendor/mx-xlsx.js` | **PORT** parsers, **REBUILD** workflow | Parsers stay as the deterministic baseline. Workflow moves to server jobs with the state machine (T3.1). |
| Document pipeline, OCR | not supported (text PDF only) | **REPLACE** / new | `DocumentProcessor` interface, OpenAI adapter, browser OCR fallback. |
| Assistant MA01 to MA04 | deterministic, `meranti-assistant` block | **PORT** as fallback, **REBUILD** with OpenAI tools | The deterministic workflows remain the AI-off fallback. |
| Onboarding Studio | `public/onboarding/` (modular) | **PORT** | Cleanest code base. Domain services, policy and mapping move across with their unit tests. |
| Browser Connector (adapter, field maps, mock portal) | `public/connector/*`, `public/mock-portal/*` | **PORT** | Becomes the base for the extension adapter engine (Phase 4). |
| Chrome extension PoC | `extension/meranti-connector/` | **REBUILD** as `/extension` package | TypeScript, Vite, tests. Mock portal first. Real portal gated (X5). |
| Password gate | `middleware.js` | **REPLACE** | Real sign-in replaces the shared password. A separate preview gate may stay for non-public previews. |
| Demo notices ("Demo Only", "Fill with Demo Data") | inline banners and per-form buttons, `r10-sample-fill` | **REPLACE** | One floating demo panel behind `NEXT_PUBLIC_DEMO_MODE` (D-05). |
| Sample library and fixtures | `public/samples/hdi/` (A to E, invalid), `tests/fixtures/`, `state-v25/v26.json` | **KEEP** | Seed scripts load them. Basis for the OCR/AI eval set. |
| Tests | ~35 Playwright and Node scripts | **PORT** as behavioural specs | Rewrite selectors per slice. The Ver 2.8 counts (618) remain the parity reference. |
| CI | `pr-ci.yml` | **PORT** | Add type check, lint, SQL/RLS tests, AI eval, secret scan, `npm audit`. |
| Docs | `docs/*` | **KEEP** | Use as specifications. Update Log and release notes follow the bilingual template. |

## Slice order (proposal)
1. Foundations: Next.js and TypeScript app shell, design tokens, i18n, demo panel, Supabase schema for tenancy, Auth, `has_permission()`, first RLS tests, CI.
2. Master data: organizations, facilities, suppliers, ingredients, products and BOM versions.
3. Applications, readiness, certificates, tasks.
4. Document import, storage, OCR, AI extraction and review.
5. Audit, CAPA, training, regulatory records.
6. Connect: invitations, requests, delivery, version-bound grants, revocation.
7. Assistant MA01 to MA04 on OpenAI.
8. Extension (Phase 4) and release package (Phase 5).

Slice 1 and one master-data module end to end are the proof of the pattern. Pace is reviewed after that before committing to the rest.

## Risks
- Full parity across 24 OS and 12 Connect modules is many PRs. Counting the demo's 623 functions as a guide, expect a long tail of small rules.
- The existing test selectors do not carry over. Parity is judged by behaviour, not by green legacy tests.
- Free-tier limits (Vercel Hobby, Supabase Free pausing and storage caps) may need an upgrade for sustained use. To be re-verified.
