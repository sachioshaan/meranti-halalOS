# Baseline Verification Report — MERANTI v0.10.0 candidate (MER-001)

Date: 2026-12-07 (Asia/Kuala_Lumpur) · Author: Claude Code (session) · Status: EXECUTED

## 1. Repository and deployment

| Item | Verified value | How |
|---|---|---|
| `main` HEAD | `4c29f522d84279e83c5a49987fc2662c1a00edd1` (Merge PR #5) | `git fetch` + `git log origin/main` |
| Commits after the reviewed SHA | None. `main` == reviewed SHA | same |
| Production alias commit | **Not directly verifiable from this environment.** The GitHub deployments/statuses API returns HTTP 403 to this integration. `/__build` sits behind the password gate. The production URL was confirmed to serve the password page (WebFetch). Vercel deploys `main` automatically, and no other branch was promoted. | gh api (403), WebFetch |
| Working tree | Clean, new branch `claude/v0-10-0-1796634788` from `origin/main` | `git status` |
| Open PRs | #1 Onboarding Studio v0.1 (`claude/project-thread-jn1tro`, head `e544f6c`), not merged | gh api |
| Notion references (Appendix B §2) | **Not read.** The two Notion URLs were not opened in this session. Nothing is claimed from them | — |

## 2. Executed baseline tests (at `4c29f52`, before any change)

| Suite | Command | Result |
|---|---|---|
| Browser E2E (Playwright/Chromium, CSP-applying static server) | `node tests/serve.mjs 8096 & BASE=http://localhost:8096/ node tests/demo.e2e.mjs` | **95 / 95 PASS** |
| Middleware gate | `node tests/middleware.test.mjs` | **9 / 9 PASS** |

Raw results are kept as `docs/v0.10.0/baseline/latest.json` and `latest.md`. Baseline screenshots are in `docs/v0.10.0/baseline/screenshots/`.

## 3. Screen inventory (navigation as rendered at baseline)

| Perspective | Menu groups → pages |
|---|---|
| Buyer HE / QA (BUY-A, BUY-B) | Home (dashboard, tasks & approvals, notifications & activity) · Halal Operations (applications, ingredients & products, documents & certificates, renewals, audit & CAPA, training) · MERANTI Connect (evidence requests, SKU impact & mapping, QA & HE review) · Data & Intelligence (data onboarding, connected sources, AI assistant) · Organization (company & facilities) · Demo tools (scenario tests, pilot lab) |
| Supplier QA (SUP-A) | Home · Supplier workspace (documents & certificates, source evidence, renewals) · Connect (buyer requests, evidence review, sharing permissions, direct delivery) · Organization (supplier profile) · Demo tools |
| Distributor (DIST-A) | Home · Connect (partner requests, evidence delivery) · Organization (partners, source catalog) · Demo tools |
| Platform demo operator | Home (overview) · Organization · Demo tools |
| Outside the shell | Password page (middleware), demo login, welcome, 7-step registration (r08/r09), legacy views routed into the studio by `render()` |

## 4. Domain stores (audit summary; details in ADR-001)

| Store | Role | Notes |
|---|---|---|
| `D.tenancy` | Authoritative: organizations, facilities, users, memberships, archived registrations | r11 |
| `D.v02` | Authoritative operational domain: orgs (mirror for display), relationships, products, ingredients, bom, applications, documents, requests, grants, deliveries, impacts, reviews, tasks, audit | `orgs` duplicates organization identity for display. The ID is shared, so there is no divergence |
| `D.v02.migration` | Staging only (import drafts, jobs) | publish moves rows into `D.v02` |
| `D.registration` | Onboarding progress (single active registration; finished ones archived into `D.tenancy.registrations`) | r08/r09 |
| `D.v095` | Derived: simulated connector records, derived tasks/alerts, AI Agent Projects | rebuilt from fixtures, never authoritative for compliance |
| Legacy `D.*` arrays from 0.7 (`D.applications`, `D.documents`, …) | **Unused by the current shell.** `render()` routes legacy views into the studio | kept for reset compatibility, not displayed |

## 5. PR #1 (Onboarding Studio v0.1) comparison

- Separate app under `/onboarding` with its own ES-module domain (`service.js`, `storage.js`) and its own organization/certificate store. Merging it as-is would create **competing authoritative records** (forbidden by Appendix B §9).
- Its **XLSX reader (`xlsx.js` + `zip.js`) is reusable as-is**: macros refused, formulas never evaluated, external links ignored, zip-bomb (ratio/size/entry) guards, path-traversal refusal, and unit tests exist (`onboarding-studio/tests/security.test.js`). Decision: reuse these two modules (copied verbatim, self-hosted, CSP-compatible) behind the existing staging pipeline. Its domain store, UI and adapter are **not** adopted.
- Conflicts with `main`: README.md, vercel.json, middleware.js (PR #1 adds `/onboarding` headers and a redirect). PR #1 stays open and unmerged.

## 6. Global function wrappers found

Legacy wrapper chains (0.7 → r08 → r09 → v095): `login`, `r08Next`, `r08Flow`, `r08Back`, `r08Skip`, `r08Provision`, `r071Resume`, `r09Documents`, `r09UseDocument`, `v02TabButtons`, `v06HomeOrg`, `v06AllowedTab`, `resetDemo`, `render`, `loginScreen`, `changeCapa`. r12/r13 added `visibleNav`, `v05Home`, `r08Flow`, `v05AuditBoard`, `v095AgentProjects`, `v07Onboarding`, `setLanguage`. **Plan: fold the r12/r13 wrappers back into in-place definitions (no new overrides).** Legacy chains are documented, not rewritten (uncontrolled-rewrite risk).

## 7. Known issues at baseline (carried into the plan)

1. The middleware falls back to password `1124` and a fixed salt. The cookie is a deterministic hash of the password (bearer token), with no rate limiting (P0-01).
2. A single `activation` string is overloaded (`Core Activated` is set on finishing setup) (P0-02).
3. "Valid" is computed from the date alone (P0-03).
4. Today's Priority = first item after a simple sort. Waiting/actionable is a heuristic (MER-006).
5. Malay is a partial dictionary. Many strings fall back to English silently (MER-009).
6. PDF/image wording is "Not processed — OCR is disabled", which is not the specified message (MER-014).
7. Supplier → buyer relationships can only be created by the platform operator. There is no invitation flow (MER-013).
8. CAPA has no severity, assignee or due date, and root cause, plan and evidence are captured in one QA step (MER-016).
9. The engineering docs still cite 76 tests in places (P0-04).
