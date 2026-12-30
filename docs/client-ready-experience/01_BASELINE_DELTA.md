# 01 Baseline & delta audit (PM-200)

## Verified baseline (2026-12-23, evidence type: direct observation + automated execution)

| Item | Value | How verified |
|---|---|---|
| `origin/main` | `8fab00a055c0ec070e5e8819cb7f86ad32b190c3` | `git fetch` + `git rev-parse` |
| Production `/__build` | commit `8fab00a…`, environment `production`, branch `main`, release `MERANTI platform Ver 2.1`, deployment `dpl_3fc3e2JotmY2tbe9a3Dr2XKeTBZi` | `curl https://meranti-demo.vercel.app/__build` |
| Working branch | `claude/project-thread-0fqr8n` = `8fab00a` at start, no uncommitted work | `git status` |
| AGENTS.md | **not present** in the repository (spec asked to read it) | `ls` |
| Baseline suites | 16 suites, **550/550** pass at `8fab00a` (re-run today, not copied) | `logs/baseline-8fab00a/` |

The "not merged" wording in the R2 report is historical: PR #14 (5479907) and PR #15 (8fab00a) were merged on the CEO's
explicit requests in this thread on 2026-12-22.

## PM observations reproduced (fresh synthetic session, Aina / Halal Executive / Nusantara Foods, EN)

| PM observation | Reproduced? | Evidence |
|---|---|---|
| Assistant Retrieve shows 3 CTAs | Yes (Start Retrieve, Import Historical Application from Documents, Import a local file instead) | `screenshots/before/assistant-1440.png` |
| "Continue your work" uses numeric steps | Yes: column "Step" printed `String(s.step)` | code `asHome` (index.html) |
| APP-2409 readiness 6/12 as plain text instructions without links | Yes | `screenshots/before/app-readiness-1440.png` |
| Today's priority repeated in My work | Yes (same title as an Action required card) | `screenshots/before/dashboard-1440.png` |
| Brand placeholder | Yes (no authentic Tanggam master) → candidate: Tanggam SVG from the Notion guideline | see 04 §Logo |
| Fictional-data / non-authority warnings visible | Yes, kept | all screenshots |

Saved-session behaviour was checked separately: a pre-Ver 2.2 saved state (legacy `D.reviews['check-N']`) is upgraded by DATA-03.

## Effective owner map of the touched features (read/write authority)

| Feature | Effective function (last override wins) | Writer / guard | Ver 2.2 change |
|---|---|---|---|
| Assistant home | `asHome` ← hdi/workflow.js ← connector-app.js ← **cx.js** | read-only projection | chooser + resume list (presentation) |
| Assistant start | `asStart`, `hdiStart` (unchanged) | `asAvailable`, `asPrep`, `hdiCanImport` | none |
| Readiness | `rsReadiness` ← core-restore-d ← premises ← assistant (impact) | predicates unchanged | checklist view only (`rsDetail` ← **cx.js**) |
| Declarations save | `rsSave` (unchanged) | `rsCanPrepare`, `RS_EDITABLE` | none |
| HDI review | `hdiMatchView` ← **cx.js** | `hdiDecide/hdiConfirm/hdiImport` (unchanged) | filters (display only) |
| Dashboard | `mxDashboard` ← Modern Light ← **cx.js** | `mxWorkItems` (unchanged) | de-duplication |
| Connect request detail | `mxRequestDetail` ← **cx.js** | `mxResponsible`, `mxNextAction` (unchanged) | position badge |
| Checklist answers | legacy `checklists()` wrote global `D.reviews` → **cx.js** `cxCheck` writes `v02().cxChecklist[org]` | active membership, not PLATFORM | scoped (PM-205) |
| Committee / users / reports | legacy globals over all `people` / `D[key]` → **cx.js** | membership | scoped projections |
