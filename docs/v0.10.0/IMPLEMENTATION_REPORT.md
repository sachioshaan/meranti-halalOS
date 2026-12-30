# MERANTI Ver.0.10.0 candidate — Implementation Report

Document status: **PROPOSED — CEO approval pending.** This is a synthetic demo candidate on a Vercel **Preview**. It is not an approved commercial version and not a production system.
Date: 2026-12-07 · Branch: `claude/v0-10-0-1796634788` · Base: `main` @ `4c29f52` · Tested commit: `1f48adc` (later commits on the branch change only documentation and test results) · Build: `static-r14`, onboarding module "Onboarding r14".

## 1. Executive summary

All 20 work packages were implemented as one release on top of the reviewed production commit, without a redesign and without new global overrides. The access gate now fails closed with signed, time-limited sessions. Certificates separate the stated date from the human evidence review and from issuer/scope checks, and the word "Valid" is gone. The dashboard ranks work deterministically and opens the exact record. Connect requests have a full workspace. Onboarding has three phases, nine persisted schemes, honest intake (Mode C), XLSX import through the reviewed PR #1 parser, duplicate detection and a review step with sections A–E. Each onboarding path ends in a recorded First Value that is not an approval.

Executed results at `1f48adc`: gate **33/33**, existing regression suite **95/95** (8 expectations updated because the behaviour changed on purpose), new acceptance suite **82/82** including Scenarios A–G, six widths, three languages and axe-core.

Blockers for a verified Preview / any production use:
1. Access: per the CEO decision of 2026-12-07 the demo is **open without a password** when `DEMO_PASSWORD` is not set (see SECURITY_CORRECTION_REPORT §6). Only if the production project still has an old `DEMO_PASSWORD`, it must be removed (open) or completed with `DEMO_COOKIE_SECRET` (gated) before a merge.
2. Bahasa Melayu is machine-drafted and unverified (~100 strings still fall back to English on core screens).
3. Scheme applicability and readiness checklists need validation by a qualified person (VALIDATION REQUIRED).
4. Usability KPIs were **not measured** (no user testing).

Production was **not changed**. Nothing was merged into `main`.

## 2. MER-001 … MER-020 implementation matrix

Legend: IMPLEMENTED · TESTED · PARTIALLY IMPLEMENTED · SIMULATED · NOT IMPLEMENTED · VALIDATION REQUIRED.

| MER | Scope | Main changes (files) | Acceptance tests | Result | Status |
|---|---|---|---|---|---|
| 001 | Baseline audit | `docs/v0.10.0/BASELINE_VERIFICATION_REPORT.md`, baseline results and screenshots | baseline 95/95, 9/9 | PASS | IMPLEMENTED · TESTED (production SHA not verifiable: API 403) |
| 002 | Security gate | `middleware.js`, `tests/middleware.test.mjs` | 33 gate checks | 33/33 | IMPLEMENTED · TESTED; open by default per CEO decision, optional signed gate |
| 003 | Activation | `mxActivation`, `mxRecordOutcome`, `mxFirstStep`, `r08Finish` (index.html) | ACT-01/02, ONB-06/07, SCN-A | PASS | IMPLEMENTED · TESTED |
| 004 | Domain integrity | ADR-001; `mxCan` keys; relationship checks generalised in `v02CreateRequest`/`v02Deliver` | AUTH-01…05, DOM-01/02, regression D/U groups | PASS | IMPLEMENTED · TESTED (client-side only) |
| 005 | Certificates | `mxDateStatus`, `mxEvidenceOf`, `mxIssuerScope`, `mxCertReview`, `mxCertDetail`, `mxCertificatesView`, `mxRenewal` | CERT-01…06, DOC-04, UX-04, SCN-B | PASS | IMPLEMENTED · TESTED |
| 006 | Task intelligence | `mxWorkItems`, `mxRankWork`, `mxRemind` | TASK-01…06 | PASS | IMPLEMENTED · TESTED; reminders SIMULATED |
| 007 | Dashboard | `mxDashboard`, `mxKpis`, alerts, legacy overview removed | TASK-05/07, UX-03 (regression) | PASS | IMPLEMENTED · TESTED |
| 008 | Connect workspace | `mxRequestDetail` (tabs, projected progress, branch states, checklist, blockers, related records, grant table, activity) | CN-01…04, E07, SCN-C/D/E | PASS | IMPLEMENTED · TESTED |
| 009 | Localization | `MS_DICT` +224 entries, i18n auditor hook in `L`/`r08Text`, form retention on language switch, glossary | UX-02, I18N-01/02, SCN-F | PASS | PARTIALLY IMPLEMENTED (Malay unverified, ~100 strings fall back) |
| 010 | QA / release | `tests/v010.e2e.mjs`, `tests/trace.mjs`, docs, PR | all suites | PASS | IMPLEMENTED · TESTED (Preview smoke blocked by env vars, §6) |
| 011 | Onboarding | 3 phases, help on every step, what/why/next errors, save/resume, back keeps values, start options in place | ONB-01…08, SCN-A/G | PASS | IMPLEMENTED · TESTED |
| 012 | Nine schemes | scheme on tenancy org, facility, workspace org; labels SC01–SC09; applicability note | ONB-05, ONB-05a | PASS | IMPLEMENTED · TESTED; applicability VALIDATION REQUIRED |
| 013 | Supplier relationships | `mxInvite`, `mxDecide`, `mxRevokeRel`, `mxRelationshipsCard` | INV-01/02 | PASS | IMPLEMENTED · TESTED; invitation delivery SIMULATED |
| 014 | Intake | Mode C message, SHA-256 duplicate refusal, XLSX via `public/vendor/mx-xlsx.js` (from PR #1), method enumeration | DOC-01/02/03/09/10/11, SEC-02 | PASS | IMPLEMENTED · TESTED; OCR NOT IMPLEMENTED (by design) |
| 015 | Human review | `mxReviewSections`, `mxRowDecide`, reclassify / match / confirm / reject / defer; stale approval reset | DOC-06/07/08/12, DOM-01 | PASS | IMPLEMENTED · TESTED |
| 016 | CAPA | 7 steps, severity / assignee / due with history, QA before HE | CAPA-01/02, UX-12 | PASS | IMPLEMENTED · TESTED |
| 017 | Contextual AI | `mxAskPanel`/`mxGuide`: 18 quick questions on 6 screens; answer, why, record, next action, escalation | AI-01/03/04 | PASS | IMPLEMENTED · TESTED; SIMULATED (rule-based, no LLM) |
| 018 | AI Projects | existing v095 projects kept; isolation and persistence tests | AI-02, AI-05, P1-07 | PASS | IMPLEMENTED · TESTED; SIMULATED |
| 019 | Information architecture | `visibleNav` → `mxNav` directly, v095 override removed, Demo controls disclosure, breadcrumbs, demo tools separated | REG-01, UX-01/02 (regression), VER-01 | PASS | IMPLEMENTED · TESTED |
| 020 | UI / accessibility | mobile menu, header wrap < 1 100 px, dialog focus/Tab/Escape, destructive button variant, widths 360–1440 | UX-01/03/04, UX-16 (regression) | PASS | IMPLEMENTED · TESTED (WCAG 2.2 AA is a target, not a certification) |

## 3. Preserved functionality

All menus and views of the baseline remain reachable (REG-01, OS-01/02). The Connect state machine, grant scoping, delivery checks, mapping, impact, QA verification and HE internal closure are unchanged and still enforced (E07, CN-01, D05). Buyer isolation and supplier BOM privacy hold (AUTH-01/02, D01/D02). Publish requires HE and a matching verified signature (DOM-01). Brand identity (colours, fonts, logo) is unchanged; only darker shades from r13 and the existing tokens are used. Details: [SCREEN_INVENTORY_AND_PARITY.md](SCREEN_INVENTORY_AND_PARITY.md).

## 4. Architecture and data

One UX module (`<script id="meranti-v010">`) replaces the five r12/r13 script blocks. The app renders once after all scripts load. New data is additive in `D.v02` / `D.tenancy`; everything shown is a projection. See [ADR-001](ADR-001_DOMAIN_OWNERSHIP.md), [ACTIVATION_STATE_MODEL](ACTIVATION_STATE_MODEL.md), [CERTIFICATE_STATUS_SPEC](CERTIFICATE_STATUS_SPEC.md), [TASK_AND_ALERT_RULES](TASK_AND_ALERT_RULES.md), [ONBOARDING_TO_DASHBOARD_FLOW](ONBOARDING_TO_DASHBOARD_FLOW.md), `docs/DATA_MODEL.md`, `docs/PERMISSION_MATRIX.md`.

## 5. UX and localization

Widths 360/390/768/1024/1280/1440: no page overflow on dashboard, certificates, request, CAPA and organization (UX-01). axe-core WCAG 2.2 A/AA: 0 serious/critical on 8 new screens (UX-03) and 10 baseline screens (UX-16). EN / BM / JA: every menu screen and the full Connect flow run in all three (SCN-F). Malay coverage on audited screens: 349 dictionary entries, about 100 strings still in English (`tests/results/v010-i18n-ms-missing.json`). Malay is **not verified**.

Usability KPIs (90 % first-task success, SUS ≥ 80, zero critical user errors, 100 % critical language coverage by users): **not measured**.

## 6. Security

See [SECURITY_CORRECTION_REPORT](SECURITY_CORRECTION_REPORT.md). Remaining limits: client-side authorization only; per-instance rate limit; localStorage persistence; no real identity.

## 7. Executed results

| Suite | Command | Commit | Result |
|---|---|---|---|
| Gate | `node tests/middleware.test.mjs` | 1f48adc | 33 / 33 PASS (`tests/results/middleware-latest.txt`) |
| Regression | `BASE=http://localhost:8096/ node tests/demo.e2e.mjs` | 1f48adc | 95 / 95 PASS (`tests/results/latest.json`) |
| v0.10.0 acceptance | `BASE=http://localhost:8096/ node tests/v010.e2e.mjs` | 1f48adc | 82 / 82 PASS (`tests/results/v010-latest.json`) |

Environment: Chromium (Playwright 1.63.0, pre-installed) · Node 22 · Linux · static server `tests/serve.mjs` applying the `vercel.json` headers (CSP). Traceability: [TRACEABILITY.md](TRACEABILITY.md). No test was skipped. Evidence screenshots: `docs/v0.10.0/after/`, `tests/results/screenshots/`.

## 8. Known limitations and deferred scope

See `docs/KNOWN_ISSUES_AND_DEFERRED.md` (r14 section) and `docs/PRODUCTION_READINESS_GAP_REGISTER.md`. Notably: OCR/LLM/Drive/ERP/government connections are not implemented (by instruction); reminders and invitations are simulated; the matrix allows Procurement to create requests but the existing request form is HE-only (pre-existing inconsistency); pre-r12 wrapper chains are documented, not rewritten. Notion references in Appendix B were **not read** in this session.

## 9. Brand and regulatory dependencies

Brand/Creative design system: not delivered; no visual redesign was made. Regulatory: scheme applicability, required documents and any wording about certification must be validated by a qualified halal executive (VALIDATION REQUIRED). Malay: native review required.

## 10. PR, Preview, production, rollback

* PR: opened from `claude/v0-10-0-1796634788` into `main` (link in the PR list). **Not merged.**
* Preview: created automatically by Vercel for the branch; open without a password (Vercel's own deployment protection may still ask a Vercel login for Preview URLs).
* Production: **unchanged** (still `main` @ `4c29f52`).
* Rollback: nothing to roll back in production. If the PR is merged later and must be reverted, revert the merge commit on `main` (Vercel redeploys automatically) or promote the previous production deployment in Vercel. Browser data is additive and stays readable by the previous version.

## 11. CEO decisions requested

| Decision | Recommendation | Decision status |
|---|---|---|
| Demo access without a password | Decided by the CEO on 2026-12-07 | APPROVED |
| Merge to `main` (production) | After Preview review; remove any old `DEMO_PASSWORD` in Production first | UNDER REVIEW |
| Expiring-soon default of 90 days (30/60/90 selectable) | Keep 90 as the proposed operational default | PROPOSED |
| Malay native review before claiming BM support | Required | VALIDATION REQUIRED |
| Scheme applicability text and checklists | Expert validation | VALIDATION REQUIRED |
| PR #1 (Onboarding Studio) | Close or keep as reference; its XLSX reader is now reused here | UNDER REVIEW |

Recommended next iteration: native Malay review, expert validation of scheme content, a short moderated usability test to measure the KPIs, and server-side authorization if the demo moves toward a pilot.
