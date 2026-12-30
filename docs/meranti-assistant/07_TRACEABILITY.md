# 07 — Functional coverage and traceability

Status of every required test (source: `tests/assistant.e2e.mjs`, run on tree of `de0d802`). All functions are **SIMULATED** where they touch an external system.

| ID | Requirement | Status |
|---|---|---|
| AST-001 | Assistant reachable from AI Assistant group; AI Assistant projects kept | TESTED |
| AST-002 | Each card starts a working workflow; cancel changes no record | TESTED |
| RET-001 | Historical synthetic application retrieved and previewed with provenance | TESTED (SIMULATED source) |
| RET-002 | Master data matched and reused; possible match never auto-confirmed | TESTED |
| RET-003 | Duplicates detected; unknown stays unknown | TESTED |
| RET-004 | Conflicts need QA/HE decision; Procurement refused | TESTED |
| RET-005 | Controlled publication via Review Inbox, then HE publishes one record | TESTED |
| RET-006 | Published record opens in Application Management; no separate app DB | TESTED |
| RET-007 (extra) | Repeated retrieval is idempotent | TESTED |
| REN-001…007 | Baseline, classification, supplier change, BOM revision, expired evidence, draft with tasks (no invented dates), parent unchanged | TESTED |
| APP-001…006 | Draft end to end, master reuse by reference, 9 schemes, missing info, simulated mapping with ownership, continue in Application Management | TESTED (mapping SIMULATED · VALIDATION REQUIRED) |
| SYN-001…003 | MYeHALAL / MyHALALINGREDIENTS / e-Cert reconciliation cases | TESTED (SIMULATED) |
| SYN-004…007 | Both values shown; authorized resolution only; idempotent re-run; history and audit | TESTED |
| SEC-001…005 | Cross-org denied and audited; QA cannot publish; direct calls guarded (supplier, forged org, inactive membership); stale review blocks publication; 0 external requests | TESTED (browser-local) |
| UX-001…003 | Workflow text in EN / BM / JA | TESTED (BM is a draft translation — VALIDATION REQUIRED by native reviewer) |
| UX-004 | Resume after reload at the same step | TESTED |
| UX-005 | Invalid input refused, recoverable | TESTED |
| UX-006 | 390 px without page-level horizontal overflow | TESTED |
| REG-001…006 | Applications, Connect, onboarding, approval template, existing records/audit, AI Assistant projects unchanged | TESTED (plus all earlier suites, see 08) |
| — | Assistant for Food Premises / supplier orgs | NOT IMPLEMENTED |
| — | Real MYeHALAL / MyHALALINGREDIENTS / e-Cert interfaces | NOT IMPLEMENTED (by design; VALIDATION REQUIRED) |
| — | Link from Renew to the existing impact-assessment workflow | IMPLEMENTED · TESTED (FIX-REN-01…04) |

## CEO review refinements (tests/assistant-fix.e2e.mjs, commit dc6d78a)
| ID | Requirement | Status |
|---|---|---|
| FIX-RET-01 | Imported record has source, stated status, import time/user, verification state | TESTED |
| FIX-RET-02 | Unverified status not shown as filing/certification; filing, submission, e-Cert refused | TESTED |
| FIX-RET-03 | Repeat import: no duplicate record or staged row | TESTED |
| FIX-RET-04 | File handoff to Data Management and back to the same session, across reload | TESTED |
| FIX-RET-05 | Cross-org historical lookup denied and audited | TESTED |
| FIX-REN-01 | Supplier/ingredient change linked to ingredient, supplier product, SKUs, BOM, applications | TESTED |
| FIX-REN-02 | Linked impact assessment created and opened from Renew | TESTED |
| FIX-REN-03 | Repeat reassessment: no duplicate assessment or draft | TESTED |
| FIX-REN-04 | Open assessment blocks internal review; no role shortcut | TESTED |
| FIX-APP-01 | One canonical draft, master data referenced | TESTED |
| FIX-APP-02 | Master-owned fields corrected only in the owning module | TESTED |
| FIX-APP-03 | Company approval template enforced; edits versioned; approval ≠ filing | TESTED |
| FIX-SYN-01 | Simulated, non-live labelling | TESTED (SIMULATED) |
| FIX-SYN-02 | Repeat comparison: no duplicate tasks/staged rows | TESTED |
| FIX-SYN-03 | Unauthorized resolution rejected | TESTED |
| FIX-UX-01 | Aina walkthrough of all four workflows by visible buttons | TESTED (automated); live CEO walkthrough on Preview: pending |
| FIX-UX-02 | Save, reload, resume | TESTED |
| FIX-UX-03 | EN/BM/JA, axe 0 violations, 390 px, labelled controls | TESTED (BM native review: VALIDATION REQUIRED) |
| FIX-REG-01…03 | Core Halal OS, Connect, onboarding/imports | TESTED (in-page + all existing suites, 425/425) |
