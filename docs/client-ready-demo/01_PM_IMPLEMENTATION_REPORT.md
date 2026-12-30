# 01 · PM implementation report — client-ready demo stabilization (R2)

Date: 2026-12-21 (MYT) · Spec: *MERANTI Integrated PM Master — Client-Ready Demo Stabilization (R2)* · Repository: Qbone1124/meranti-demo

| Item | Value |
|---|---|
| Base (verified) | `main` @ `36b4a5173484a9903ac7284561f378d9ba6bdfc2` — `origin/main` had not advanced when the branch was cut |
| Branch | `claude/project-thread-0fqr8n` (session-assigned branch; the spec's example name `feature/client-ready-demo-stabilization` was not used because this environment may only push the assigned branch) |
| Code candidate tested | `bc468bb` (all suites 550/550 locally, see [05](05_TEST_RESULTS.md)) |
| Merge / Production | **Not done.** Feature branch → PR → Vercel Preview only. Merge needs explicit CEO approval. |
| Release name | "Ver 2.x stabilization candidate" — **pending CEO approval**; documentation baseline = Product Demo Ver 2.0 |

## 1. Source inventory and availability

| # | Source | Status | Notes |
|---|---|---|---|
| 1 | Latest CEO decisions (demo first; backend design only) | Read (this master) | Other departmental proposals treated as recommendations |
| 2 | Product Bible parent / Ver 1.0 (Notion `43d9aeed…b4f2`) | **Read** (2026-12-21, last edited 08:06 UTC, unverified page) | Two children: Ver 0.0 and Ver 1.0 → Ver 1.0 is the latest. Only IDs and short titles are cited in this public repo (confidential content not copied). |
| 3 | Product Demo parent (Notion `4149aeed…6b5d`) | **Read** | Children Ver 0.0 … Ver 1.0, **Ver 2.0** (latest). Ver 2.0 body not re-read in full; used as the documentation label only. |
| 4 | Product Demo Update Log | Linked from Product Demo; not edited | Proposed text in [11](11_NOTION_UPDATE_PROPOSAL.md) |
| 5 | Five departmental feedback files (CPO, CTO, UI/UX, QA-005, Halal Ops) | **Not available in this session** | Only the consolidated master was attached. IDs from the master's crosswalk (§14) are used; reproduction is our own. |
| 6 | Historical specs, AGENTS.md | Repo docs read (m309, meranti-assistant 09/21/22, restore-core, modern-light-v2, pr-ci.yml). **No AGENTS.md exists** in the repo. |
| 7 | PRs #11–#13 | Merged into main on 2026-12-21 (verified in git history). No claim about separate CEO approval is made. |
| 8 | Halal Ops primary references (MPPHM/MHMS, circulars) | **Not available** | Every regulation-dependent item stays VALIDATION REQUIRED |

Conflicts recorded: (a) on-screen version label said "0.9.5 Feature Bridge" / "Ver.0.10.0 candidate" while Notion's latest is Product Demo Ver 2.0 → resolved by PM-A08 as a *documentation* label, candidate name pending CEO; (b) permission matrix says `request.create` = HE + Procurement while the Buyer Request button/domain allowed HE only → PM-A01.

## 2. Evidence levels (kept separate)

- **TESTED (this candidate)** — automated browser/unit checks executed on `bc468bb`, logs in `logs/candidate/`.
- **TESTED (baseline)** — same suites on `36b4a51`, logs in `logs/baseline-36b4a51/` (517/517).
- **CONFIRMED** — defect reproduced by us in a browser against the baseline before the change.
- **POTENTIAL RISK / VALIDATION REQUIRED** — not reproduced, or needs expert / CEO / native review.
- QA-005 results (Procurement failure, stale alert, APP-2409 6/12, REQ-45, I-IMP-11…) are *fixture-specific evidence from QA*, not results of this candidate and not constants.

## 3. Package progress

| Package | Status | Summary |
|---|---|---|
| 0 Baseline | Done | 517/517 on 36b4a51; 15 identities inventoried; issues reproduced (see [02](02_DEFECT_REGISTER.md)); before screenshots |
| A P0 blockers | **A01, A02, A03, A05, A06, A07 (strings), A08, A11 implemented and tested**; A04, A09 retested (no new defect); A10 partially (save/resume, toast persistence, operator audit context) | See register |
| B1–B3 journeys | **Retested through existing suites only** (regression E01–E07, restore-core, assistant, assistant-fix, m1211, extension). No new journey features. J1–J3 mapped in [03](03_COVERAGE_MATRIX.md). |
| C UX | Targeted: role-aware dashboard, disabled reasons, error alert, format panels, identity labels, BM coverage, before/after screenshots at 1440/768/390. No redesign. Logo still blocked. |
| D QA | 550/550 automated checks on the candidate. Human UAT, native BM review, expert scheme review: **not performed**. |
| Track B | Design package [06](06_TRACK_B_BACKEND_DESIGN.md) — design only, nothing live |

## 4. Scope deliberately not done in this pass (and why)

- Six Halal Ops scenarios as new modules, scheme-specific regulatory fields, menu addition / consolidation, Food Premises expansion — new policy/state; need Halal Ops + CEO decision (spec §6A).
- Connector draft-fill before approval — CEO/Halal Ops policy decision; current guard unchanged.
- Removal of single-company legacy checklist/committee/regulatory data paths — confirmed still present (on-screen note in restore-core says so); migrating them changes data ownership and needs a scoped follow-up with tests. Logged as open defect CR-D07.
- Full ≤3-click task reach measurement, actual client task completion, KPIs — not measured; no numbers claimed.
- Brand: authentic Tanggam master asset still not supplied → textual placeholder kept.

## 5. Implementation approach

All Package A changes live in one external, same-origin layer `public/client-ready/cr.js` (+ `i18n-ms.js`, `cr.css`) loaded just before `meranti-init`, plus four minimal source edits (Buyer Request guard and button, two format strings, title). No new inline script, no new CSP exception, no change to `MX_MATRIX`, the state machine or seed data. This follows the Track B B14 direction (incremental external modules instead of more inline overrides).
