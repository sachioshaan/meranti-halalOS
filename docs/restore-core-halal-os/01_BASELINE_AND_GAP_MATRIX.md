# 01 — Baseline and gap matrix

Baseline: branch `claude/meranti-modern-light-v2` @ `abf23a2` (PR #10, Preview only). Tests on the baseline: **332 / 332**.
Restoration branch: `claude/restore-core-halal-os` (code commit `85585bd`).

## Root cause of the "lost" Halal OS functions
`render()` (public/index.html, legacy core) redirects every view other than `v02studio` to `v02studio` and maps it through `v04TabForLegacy()`.
The Ver 0.7.2 screens (`applications`, `application`, `schemes`, `submission`, `capa`, `audit`, `checklists`, `assurance`, `training`, `committee`, `users`, `reports`, `regulations`, `history`, `company`, `settings`) still existed as functions over the legacy `D.*` store, but had **no tab** in the M309 navigation, so they were unreachable. Applications also lived in two stores (`D.applications` legacy, `D.v02.applications` used by Connect impact), with a colliding id `APP-2409`.

## OS01–OS24
Status legend: **Restored** = reachable and actionable on this branch, covered by a test · **Preserved** = already worked at baseline, unchanged, covered by existing suites · **Partial** = reachable but with a documented gap · **Gap** = not done in this slice.

| ID | Capability | Before (abf23a2) | After (this branch) | Where | Test |
|---|---|---|---|---|---|
| OS01 | Daily workspace & tasks | Working (Home / My work) | Preserved; e-Cert expiry now creates a dated renewal task | Home | m309, F-INT-03 |
| OS02 | Company / premises | Org setup working | **Restored (D)**: facility register per organization (add, deactivate, schemes); applications pick from it and readiness requires an active facility | Org & Settings → Facilities | F-OS-06 |
| OS03 | Users / roles / invitations | Demo identity switch only | **Partial (D)**: members list + simulated invitations (record / accept / revoke, HE/Admin only). No email, no new sign-in identity; role changes stay in demo controls | Governance | F-OS-04 |
| OS04 | Scheme setup / guide | Unreachable | **Restored**: 9-scheme registry, start application per scheme, VALIDATION REQUIRED labels | Halal Ops → Scheme guide | F-OS-01 |
| OS05 | Application | Read-only list; legacy screens unreachable | **Restored**: create New/Renewal/Amendment, edit/save/reopen, 8-tab workspace, readiness, review, package, filing record | Halal Ops → Applications | F-APP-01…08 |
| OS06 | Renewal workflow | Certificate renewals working | Preserved + application Renewal from a filed application | Renewals, Applications | F-APP-07 |
| OS07 | Certificate repository | Working | Preserved; application evidence links reference it | Documents & certificates | m309, F-APP-03 |
| OS08 | Ingredients / inputs | Working | Preserved; application derives ingredients from linked SKUs' BOM | Ingredients & products | F-APP-03 |
| OS09 | Supplier management | Working (Connect) | Preserved | Connect | regression, v010 |
| OS10 | Products / BOM | Working | Preserved | Ingredients & products | v010 |
| OS11 | Document intake | Working (Data Management) | Preserved | Data Management | studio, m309 |
| OS12 | Audit center | Only Connect impact summaries | **Restored (basic)**: plan audit, record findings, close only when CAPAs closed | Audit & CAPA | F-OS-02 |
| OS13 | CAPA | M309 CAPA guide | **Restored**: legacy CAPA board (review / move status, HE-only close) + CAPA created from audit findings | Audit & CAPA | F-OS-02 |
| OS14 | Training / competency | Guide only | **Restored**: legacy register with Verify + new "Record training" form | Training | F-OS-05 |
| OS15 | Halal governance | Unreachable | Legacy committee view visible (read-only, as in Ver 0.7.2) | Governance | F-OS-01 · **Partial** |
| OS16 | IHCS / HAS | Unreachable | **Restored**: IHCS/HAS demo draft generation + review checklist | IHCS / HAS | F-OS-01 |
| OS17 | Change & versioning | Connect change events | Preserved + application version/re-review on edit and on evidence version change | Applications | F-APP-05 |
| OS18 | Traceability | SKU impact & mapping | Preserved; application shows ingredient ← source product via BOM | Applications → Products & ingredients | F-APP-03 |
| OS19 | Internal approval workflow | Fixed QA→HE for Connect | **Restored/New**: company-configurable sequential / parallel (quorum) application approvals | Org & Settings → Approval settings | F-APP-04, F-OS-03 |
| OS20 | Audit & decision history | Global audit log | Preserved + per-application history (who / role / version) | Applications → History | F-APP-02 |
| OS21 | Work automation | Tasks | **Restored (D, simulated)**: reminder check lists tasks past an existing due date and escalates each once to the HE; renewal task from e-Cert expiry. No messages sent | Governance | F-OS-07, F-INT-03 |
| OS22 | Reports & exports | Unreachable | **Restored**: legacy CSV reports + application register CSV | Reports | F-OS-01 |
| OS23 | Data onboarding | Working | Preserved | Data Management | studio, onboarding |
| OS24 | Regulatory references | Unreachable | **Restored**: legacy regulatory updates, Analyze, Create follow-up tasks (all fictional / unverified) | Regulatory references | F-OS-01 |

## CN01–CN12 (MERANTI Connect)
No Connect code was changed. All Connect suites pass unchanged: regression 95/95 (incl. E01–E07 governed flow), v010 82/82, m309 22/22, plus F-CN-01 (request creation next to the restored OS).

## Known gaps carried forward
- **CEO decision 2026-12-08:** Food Premises (PREM-A) now has Applications, Scheme guide, Training, Facilities and Approval settings. SC02 applications use menu items, premises documents (licence, pest control, supplier certificate list; reviewed by the PIC / Restaurant HQ) and premises training; Restaurant HQ approves and records filing (F-PREM-01). M309 test IA-03 was updated **because of this decision** (it used to assert that premises had no `apps` tab); the change is commented in the test.
- CAPA and training records are now scoped to their organization (legacy ones to Nusantara Foods, F-DAT-02). Checklist, committee and regulatory records still come from the single-company legacy data.
- Audit X01–X14 audit file was not attached to this session; this matrix uses the OS/CN tables in the prompt as the baseline.
