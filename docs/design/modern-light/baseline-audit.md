# Baseline audit — MERANTI Modern Light (Phase 0)

Decision status: PROPOSED — pending CEO design approval.

## Verified starting point
| Item | Value | How verified |
|---|---|---|
| Production commit | `ca692a7` (merge of PR #8) | GitHub `main` head at start; Ryo confirmed production after merge request |
| Branch | `claude/meranti-modern-light-redesign` from `origin/main` | git |
| Source | single static `public/index.html` (~560 KB, 14 inline scripts, 11 style blocks) + `middleware.js` | code reading |
| Existing tests | gate 33, regression 95, v0.10 82, studio 20, m309 22, onboarding unit 39, onboarding e2e 17 = 308 | CI run on PR #8 head (green) and local run on this branch before styling |

## Screen inventory (canonical navigation, all existing destinations)
Home: My dashboard, Shared tasks & approvals, Notifications & activity ·
Halal Operations: Applications, Ingredients & products, Documents & certificates, Renewals, Audit & CAPA, Training, SKU impact & mapping, Internal QA & HE approvals (supplier: Documents & certificates, Product & source evidence, Renewals; distributor: Source catalog, Renewals) ·
MERANTI Connect: Evidence requests / Customer requests / Partner requests, Evidence review, Sharing permissions, Direct delivery / Evidence delivery ·
Data Management: Imports, Review Inbox, Connected sources, Import History · AI Assistant projects ·
Organization & Settings · Demo tools: Scenario tests, Pilot & Value Lab · Login · Onboarding (7 internal steps, 5 user-facing stages) · Request detail (Overview / Impact / Review).
43 navigation destinations were rendered for Halal Executive (BUY-A), Supplier QA (SUP-A) and Distributor Operations (DIST-A) without page errors.

## Roles checked
Halal Executive, Quality Assurance, Procurement, Administrator (operator), Supplier QA, Distributor Operations, OEM Factory QA, Brand Owner QA, Food Premises PIC — navigation per role is unchanged (tests IA-01…07).

## UI findings (before)
| # | Finding | Evidence |
|---|---|---|
| B1 | Dark pine sidebar dominates the screen; brand green used as a surface, not an accent | before/02-dashboard-1440.png |
| B2 | Mixed text-symbol icons (◫ ▤ ⇄ ⇧ ✦ ▥ ⚙) | before/02 |
| B3 | Placeholder logo mark "A" | before/02 |
| B4 | Three demo disclosures stacked (top bar, synthetic notice, demo controls) push content down | before/04 |
| B5 | Workspace chip and role selector repeat the same organization/role text | before/02 |
| B6 | Design tokens declared 3–4 times; component colours hard-coded | `--pine` ×3, `--muted` ×4 (M309 audit) |
| B7 | Status pills, tags and tiny text at 11 px | computed styles |
| B8 | KPI values inside nested bordered boxes; cards with shadows and mixed radii | before/02 |
| B9 | Grant expiry date input had no associated label (axe `label`, critical) | axe on Supplier QA › Sharing permissions |
| B10 | Login right panel: dark full-bleed marketing panel | before/01 |

Before screenshots (real captures, 1440 px unless named): `screenshots/before/01…13`.
