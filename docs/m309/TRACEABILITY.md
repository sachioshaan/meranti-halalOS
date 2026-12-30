# M309 traceability matrix

Code SHA for all results below: `605cbda` (docs-only commits may follow). Decision status of every row: PROPOSED (CEO approval pending) unless stated.

| WP | Requirement (source) | Files | Acceptance | Implementation | Tests | Residual risk |
|---|---|---|---|---|---|---|
| M309-01 | Baseline audit, actual test results (§3, A14) | docs/m309/CTO_TECHNICAL_AUDIT.md §1 | all suites run on 309541e | IMPLEMENTED | baseline 281/281 | — |
| M309-02 | Deny-by-default authorization (B, C) | index.html meranti-m309-core `mxCan` | unknown/malformed/missing action, unknown org denied | IMPLEMENTED | SEC-01, SEC-02, SEC-03, U03 | client-side only |
| M309-03 | Mutation guards, membership role (B) | `v02Act`, `m309Wrap` | non-member denied + audited; onboarding edits need workspace + role | IMPLEMENTED | SEC-04, SEC-05, D04 | client-side only |
| M309-04 | Publish/rollback integrity (B) | v07Publish/Rollback (preserved), `mxStudioPublishAll` | HE-only publish; stale review; BOM-referenced rollback blocked | IMPLEMENTED (preserved + guard) | C-group, DATA-02, DATA-03 | audit cap 130 |
| M309-05 | Zero-certificate first action (B, C) | `mxStudioTask`, `mxFirstBusinessAction` | cannot complete with 0 certs; alternatives offered; idempotent audit | IMPLEMENTED | ACT-01..03, ST-11, ST-11b | — |
| M309-06 | Canonical Halal OS / Connect navigation (§5, A) | `mxNav`, `v06AllowedTab`, `head` | 7 groups; Impact + QA/HE in Halal Operations; deny tabs outside nav | IMPLEMENTED | IA-01, IA-02, IA-05, IA-09, OS-01, UX-01 | — |
| M309-07 | Org-type views incl. Food Premises (A) | `m309NavSpec`, `PREM-A` schema upgrade | each type has own nav; premises separate org | PARTIAL (OEM/Brand/Premises operational modules NOT IMPLEMENTED) | IA-03, IA-07, IA-08, UX-02 | scope decision |
| M309-08 | Five-stage onboarding (A, C) | meranti-r15-studio | one progress model, 5 stages, activation states | IMPLEMENTED | ST-00..16, UX-10 | — |
| M309-09 | Data Management: Imports, Review Inbox, Connected Sources, Import History (A) | `m309ReviewInbox`, `m309ImportHistory` | rows listed; QA verify / HE publish; history shows jobs + audit | IMPLEMENTED | DATA-01..04 | BM body text English |
| M309-10 | Shared tasks (A) | `mxWorkItems` DATA: item | staged rows → actionable task → Review Inbox | IMPLEMENTED | FLOW-01 | — |
| M309-11 | Dependency graph / modularization plan (§9) | CTO_TECHNICAL_AUDIT §2–3 | override inventory, extraction plan | IMPLEMENTED (document) | n/a | — |
| M309-12 | Security, data integrity, gap register, production architecture (§9) | CTO_TECHNICAL_AUDIT §4–7 | findings classified with evidence | IMPLEMENTED (document) | n/a | production blockers listed |
| M309-13 | Brand/design audit (C) | docs/design/ui-ux-audit.md | findings with evidence | IMPLEMENTED | screenshots | logo VALIDATION REQUIRED |
| M309-14 | Design system / tokens (C) | meranti-m309-styles, meranti-design-system.md | one token set, no new brand values | IMPLEMENTED | visual diff (screenshots) | legacy radii DEFERRED |
| M309-15 | UI consistency (C) | `head`, footer, modal | MERANTI eyebrow, screen titles | IMPLEMENTED | IA-04, IA-09 | — |
| M309-16 | Responsive / a11y (C) | meranti-m309-styles | 0 overflow 360–1440; 0 axe AA violations on 5 screens | IMPLEMENTED | ui-refinement-qa.md, UX-01 (v010), ST-14, UX2 | manual SR test not done |
| M309-17 | i18n (C) | `MS_DICT` additions | EN/JA complete; BM draft | PARTIAL | IA-10, SCN-F | BM native review |
| M309-18 | PR CI | .github/workflows/pr-ci.yml | runs all suites on PR | IMPLEMENTED (first run on this PR) | see PR checks | — |
| M309-19 | Full tests + traceability | tests/m309.e2e.mjs, this file | actual counts on final code SHA | IMPLEMENTED | 308/308 | — |
| M309-20 | PR + Preview + report | PR, FINAL_REPORT_JA.md | Preview only, no merge | IMPLEMENTED (Preview URL from Vercel bot) | — | CEO review |

Spec-driven test changes (assertions updated, none deleted): UX-10 (3 → 5 stages, M309-08), OS-01 / UX-01 / UX-02 (group names and
supplier Halal Operations group, M309-06/07), studio ST-01/02/13 rewritten for the five-stage order. Buyer-private menu invariant kept and widened.
