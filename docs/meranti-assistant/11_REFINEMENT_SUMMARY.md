# 11 — CEO review refinements (2026-12-09): implementation summary, changed files, coverage

Reviewed commit `2647a2c` → refined code commit `dc6d78a` (branch `feature/meranti-assistant`, PR #12). Preview only; `main` (`edb4b0c`) and Production unchanged.

## Problems fixed
| Ref | Problem in the reviewed version | Now | Status |
|---|---|---|---|
| P0-01 | Retrieved historical applications were stored as `Filed (external)` with a `filing` record, which reads like a filing | Read-only stage **Historical record (imported)**; `historical` block keeps source type/ref, status stated by the source, import time/user, review/publish users, verification = Unverified, official status = Not verified; no `filing`. Earlier imports are migrated in place (id, history, snapshot kept; `STATUS_SEMANTICS_CORRECTED` history event). See 12. | IMPLEMENTED · TESTED |
| P0-02 | "Local file" jumped to onboarding and lost the Assistant session; completion offered only two actions | Retrieve session stays open: handoff page explains destination, formats, review, current limit and return; a **Return to Retrieve** banner on Imports survives reload; completion offers Open / Start renewal from this record / Home / Import history. 7-step stepper. | IMPLEMENTED · TESTED |
| P0-03 | Renew created tasks only; no link to impact assessment | Supplier, BOM and facility changes create or reuse records in the existing `d.impacts` store with QA → HE lifecycle, shown in Audit & CAPA; open ones block internal review via readiness. See 13. | IMPLEMENTED · TESTED (routing rule: VALIDATION REQUIRED) |
| P0-04 | Mapping preview did not name the editing owner or say the official mapping is unverified | Columns: MERANTI value · Source record · Mapping · Human review · Editing owner (with "Open owner screen") · Official mapping (Unverified). Active company shown. Note that submission is simulated and only via Package & handoff. | IMPLEMENTED · TESTED (mapping SIMULATED) |
| P0-05 | Sync did not show data date or say that completion ≠ synchronisation | Fixture dates, "Last comparison performed", "nothing was read from or sent to an external system", completion text "no external or government record was read, changed or synchronized"; review states Open / Resolved / Deferred / Failed shown as such. | IMPLEMENTED · TESTED (SIMULATED) |
| UX-01 | Home showed metrics before actions | Order: intro → 4 actions → Continue your work → Needs your action (reviews, discrepancies, deferred, impact assessments, suggested next steps) → collapsed history. | IMPLEMENTED · TESTED |
| UX-04/05 | Some new labels untranslated; AI wording | BM strings added (draft, VALIDATION REQUIRED); "Rule-based · no AI model" and "rule-based, not AI" labels. | IMPLEMENTED · TESTED |

## Changed files
| File | Change |
|---|---|
| `public/index.html` | `meranti-assistant` script: state model + migration, file handoff, impact routing and QA/HE actions, mapping columns, sync labels, new home, wrappers over `rsReadiness`, `rsStageBadge`, `rsNextAction`, `rsDetail`, `rsAppsView`, `mxCapaGuide`, `v07Onboarding`; BM strings; CSS |
| `tests/assistant-fix.e2e.mjs` | new: 22 FIX checks |
| `tests/assistant.e2e.mjs` | RET-005 expectation updated (see below); nothing else changed |
| `tests/as-screens.mjs` | 6 more screenshots |
| `package.json`, `.github/workflows/pr-ci.yml` | `test:assistant-fix` |
| `docs/meranti-assistant/11–14`, `screenshots/` | this documentation |

## Test expectation changed (documented conflict)
`RET-005` asserted `internalStage === 'Filed (external)'` for a retrieved record. That is exactly the semantics P0-01 corrects, so the assertion now requires `Historical record (imported)`, an "External status unverified" external status and no `filing`. No other assertion was changed, skipped or weakened.
