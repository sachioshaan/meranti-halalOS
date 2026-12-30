# Current Implementation Audit (Gate 1)

Audited: `Qbone1124/meranti-demo`, `main` at `d927d36ad25c435c63799ac6fde90c0e27e8c6ec` (the commit serving https://meranti-demo.vercel.app on 2026-12-07).
Audit date: 2026-12-07. Method: source inspection of every script block plus browser execution (Playwright/Chromium).

## 1. Repository and deployment

| Item | Finding |
|---|---|
| Default branch | `main`; Vercel builds Production from `main`, Preview from every other branch |
| Build | None. `vercel.json` serves `public/` as static files (`framework: null`, `buildCommand: ""`) |
| Server code | `middleware.js` only (Vercel Routing Middleware): password gate, `/__login`, `/__logout` |
| App | One file, `public/index.html` (331 KB): 7 inline `<script>` blocks, inline CSS, inline `onclick` handlers |
| Other assets | `public/robots.txt` (disallow all) |
| Headers | `X-Robots-Tag: noindex`, `Cache-Control: private, no-store`. No CSP, no `nosniff`, no frame protection |
| Open PRs | #1 Onboarding Studio v0.1 at `/onboarding` (separate module; touches `middleware.js`, `vercel.json`) |

## 2. Script blocks and load order

| # | Block | Content |
|---|---|---|
| 1 | main (≈213 KB) | Ver.0.6 seed (`seed()`), legacy screens, Ver.0.7–0.9 additions, `D.v02` workflow (Request → Grant → Delivery → Impact → QA → HE), Ver.0.7 migration staging (`v07*`), navigation, `render()` |
| 2 | registration | `r08*`: 7-step onboarding (Account, Verify, Company, Purpose, Import, Review, Activate) |
| 3 | r071 | demo gate, explore-sample / start-new |
| 4 | r09 | document upload, OCR loaders, review screen, save & resume, function wrappers |
| 5 | init | first-paint `render()` |
| 6 | `v095-preservation-extension` | `D.v095`: simulated connectors, consolidated review, derived tasks/alerts, Agent Projects |
| 7 | `r10-sample-fill` | one-click sample values for onboarding |

**Defect found:** block 1 ended with a top-level `render()`. When a signed-in user reloaded the page, that render ran before blocks 2–7 existed and threw `ReferenceError: v05Home is not defined` (visible in the console on production). Fixed in r11.

## 3. Global functions overridden by later scripts

17 functions are captured and re-assigned by later blocks (wrapper chains): `render`, `login`, `loginScreen`, `resetDemo` (3 layers), `changeCapa`, `v06HomeOrg`, `v06AllowedTab`, `v05Home`, `v02TabButtons`, `r08Flow` (3 layers), `r08Back`, `r08Next`, `r08Skip`, `r08Provision`, `r071Resume`, `r09Documents`, `r09UseDocument`.
6 functions are declared twice; the later declaration wins silently: `audit`, `v03VisibleRequest`, `v02CheckMapping`, `v02Qa`, `v02Close`, `v04ChangeBOM`.

r11 adds **no new wrapper layer**: changes are made in place in the effective definition, and shared rules live in one new module (`meranti-core`) that the existing functions call.

## 4. Data stores

Everything is in one object `D`, persisted to `localStorage['ai-halal-v06-data']` (`{appsVersion:6,data:D}`); UI state `S` goes to `sessionStorage['ai-halal-v06-ui']`.

| Store | Role | Status |
|---|---|---|
| `D.v02` | Organizations, relationships, supplier products, buyer ingredients, BOM, applications, documents, requests, evidence, grants, deliveries, impacts, reviews, tasks, audit | **Authoritative** business domain for the live UI |
| `D.v02.migration` | Import jobs and staged rows (`drafts`) | **Staging**; publishes into `D.v02` |
| `D.registration` | Current onboarding session | Staging for one registration |
| `D.v095.organizations[org]` | Connector candidates, derived tasks/alerts, Agent chats | Staging + **derived** (tasks/alerts recomputed from verified rows) |
| `D.tasks`, `D.ingredients`, `D.docs`, `D.capas`, `D.applications`, … | Ver.0.6 seed | Legacy; screens still reachable through the legacy-to-unified tab map |
| `D.network`, `D.v08`, `D.pilot82`, `D.e2Pilot` | Earlier demo modules | Legacy demonstration data |
| `D.tenancy` (new in r11) | Organizations, facilities, demo users, memberships, archived registrations | **Authoritative** identity/tenancy model |

## 5. Identity and role selection

* 13 hard-coded personas in `people` (e.g. `aina` Halal Executive, `farah` QA, `hazim` Supplier QA, `sachio` Administrator).
* The studio header lets anyone pick any **acting company** and any **job title** independently. Authorization (`v02Act`) checked only the role name and the selected organization, so any persona could act for any company.
* Buyer/supplier identity was hard-coded: `['BUY-A','BUY-B']` appeared 31 times, `'SUP-A'` 33 times.

## 6. Registration provisioning (P0 defect)

`r08Provision()` mapped every new buyer onto seed slot `BUY-B` and every supplier onto `SUP-A`, then **deleted** that slot's ingredients, BOM, applications, documents, requests, evidence, grants, deliveries, impacts, reviews and tasks (or the supplier's products and requests) and renamed the organization. A second registration overwrote the first. The user id was always `new-registrant`, and that user was not persisted across reloads except through a special case.

## 7. External scripts

`r09LoadScript()` injected `tesseract.js@5.1.1` (cdn.jsdelivr.net) for images and `pdf.js 3.11.174` (cdnjs.cloudflare.com) for PDFs at runtime, without Subresource Integrity, on a page where users were invited to select their own documents. Tesseract also fetches language data and a WASM core from further third-party hosts.

## 8. Routes, views and navigation

* Server routes: `/__login` (POST), `/__logout`, everything else gated by cookie.
* Client views: `S.view` (legacy screens) is redirected to `v02studio`, whose tabs are `home, setup, request, evidence, grant, delivery, impact, review, inbox, scenarios, pilot, work, records, apps, onboarding, auditboard, training, renewals, connected, agentprojects`.
* Tab permission: `v06AllowedTab(tab)` by role + selected organization; actions: `v02Act(roles, orgs)`, `v07Guard()`, and `scopeGuard()` in the v095 bridge — three separate checks with different rules.

## 9. Other findings

| Area | Finding |
|---|---|
| Onboarding step 1 | Asked for a "demo password" (8+ chars), encouraging password reuse |
| Classification | Company documents were recognised only for the six fixtures (by `documentType` string); uploaded files had no document type, so any could be staged as a certificate |
| Uploads | Up to 15 files × 8 MB, extension-only checks, 1,500-character excerpts persisted in localStorage |
| Dates | Certificate expiry validated by regex only (`2026-02-30` accepted) |
| Connectors | Disconnecting a source **deleted** its records including verified ones and their history |
| First action | A generic "Mark orientation done" button held in a separate `localTasks` list not used by the dashboard |
| HTML | Values are escaped with `X()` in templates; 73 inline `onclick` handlers use internal ids only |
| Tests | One prior suite (`restore-095/acceptance.mjs`, 25 checks) covering the handoff acceptance list |

## 10. What r11 changes

See [CHANGE_LOG.md](CHANGE_LOG.md) and [ENGINEERING_REPORT.md](ENGINEERING_REPORT.md).


---

## Ver.0.10.0 candidate (r14) update — 2026-12-07

Supersedes the statements above about the `1124` fallback, certificate "Valid" chips, single activation string and the r12/r13 wrapper layer. Current state: [SCREEN_INVENTORY_AND_PARITY](v0.10.0/SCREEN_INVENTORY_AND_PARITY.md), [ADR-001](v0.10.0/ADR-001_DOMAIN_OWNERSHIP.md), [IMPLEMENTATION_REPORT](v0.10.0/IMPLEMENTATION_REPORT.md).
