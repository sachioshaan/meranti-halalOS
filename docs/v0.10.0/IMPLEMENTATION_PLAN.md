# Implementation Plan — v0.10.0 candidate (one coordinated release)

Branch: `claude/v0-10-0-1796634788` (from `main` @ `4c29f52`). Preview only. No merge or production change without explicit CEO approval.
Principle: improve existing functions in place. No new global overrides, no new store, no visual redesign.

## Authorized scope

- Ryo (CEO) instructed in this thread, on 2026-12-07: implement the PM master prompt, deliver a verified Preview, and do not merge or deploy without explicit CEO approval.
- Status of the requirements themselves: PROPOSED. Every decision taken here that the spec leaves open is listed under "CEO decisions" in the final report.

## Work packages, dependencies and design

| ID | Depends on | Design (what changes, where) |
|---|---|---|
| MER-001 | — | Baseline report (done), screen inventory, PR #1 comparison, ADR-001 |
| MER-002 | — | `middleware.js`: require `DEMO_PASSWORD` + `DEMO_COOKIE_SECRET` (≥32 chars), 503 config page otherwise. HMAC-SHA256 signed session `v1.iat.exp.nonce.sig`, 12 h absolute lifetime. The password fingerprint is in the MAC, so rotating the password or the secret revokes all sessions. Constant-time compare. Best-effort per-IP failure limiter (429), with a Vercel WAF rule documented as the real control. Fixed `/` redirect (no open redirect), 400/413 for malformed or oversized posts, `no-store` everywhere |
| MER-003 | MER-011 | Three derived dimensions: `mxActivation(org)` → workspace, migration, business. Each is computed from `D.registration`, `D.v02.migration` drafts and the first-action task. First Value is recorded once (`task.outcome`) with actor, org, time and source task. `r08Finish` sets workspace=Setup Ready only |
| MER-004 | MER-002 | Keep `mxCan`. New matrix actions: `relationship.invite/accept/revoke`, `cert.review`, `capa.update`. Negative tests: org switching, stale approval, duplicate publish, revoked grant |
| MER-005 | — | `mxDateStatus()` (KL timezone, configurable 30/60/90 window) and `mxEvidenceStatus()` (7 states). Issuer, recognition, number, product scope, facility scope, supplier match and version are separate review dimensions, kept per buyer, item and version in `d.certReviews` (history kept, superseded on version change). Certificate detail panel with related records, renewal → Connect request, history |
| MER-006 | MER-005 | `mxWorkItems()` returns typed items (severity, due, overdue, blocks, impact, owner, actionable, reason, completion, source). `mxRankWork()` is a documented deterministic order with stable tie-break and dedupe by source id |
| MER-007 | MER-006 | The dashboard uses the ranking. Priority CTA opens the exact record. KPI ↔ list filter parity (same projection). Activation panel. Waiting items get "Send reminder (simulated)" |
| MER-008 | — | `mxRequestDetail()` becomes a workspace: header, projected progress with branch markers, current action and checklist, blockers, related records (permission-filtered), activity timeline from the audit log (who/when), grant scope table, section tabs mapped to the existing views |
| MER-009 | all UI | `L()` already keys MS by the English source. Add a coverage auditor (`__mxI18n`) that records missing MS keys. Translate every string hit in the critical journeys (draft, unverified). Language switch keeps form values. Glossary doc |
| MER-011 | — | Phases: 1 = steps 1–4 (account, verify, company+scheme, purpose). 2 = steps 5–6 (import, review). 3 = step 7 (activate) + first task. Help panel on every step. Errors use what → why → next. Save progress / Save & exit / Continue later |
| MER-012 | MER-011 | SC01–SC09 exactly. Scheme stored on the organization and facility in `D.tenancy`, shown in Review, Dashboard and Applications. Field-applicability table marked VALIDATION REQUIRED. Scheme change with history |
| MER-013 | MER-004 | `d.invitations` (supplier → buyer). The buyer HE/Procurement accepts or declines. Acceptance creates a relationship, never a grant. Revoke blocks new delivery, history kept. The connect first action uses this instead of a fake response |
| MER-014 | — | Exact Mode C message. Duplicate upload detection. XLSX via PR #1 `xlsx.js`/`zip.js` (reviewed) into existing v07 staging. Provenance method enumerations |
| MER-015 | MER-014 | Onboarding review step with sections A–E. Candidate actions: edit, reclassify, match existing, confirm, reject/exclude, defer. Publish only after verification (existing gate) |
| MER-016 | — | CAPA 7 steps projected from impact + review records. Severity, assignee and due date fields. QA records root cause, plan, evidence and effectiveness; HE closure blocked before QA |
| MER-017 | MER-006 | In-page "Ask MERANTI" panel per screen with quick questions. Deterministic answers built from authorized records (Answer, Why, Record, Next action, Escalation), labelled simulated, with a link to the next action |
| MER-018 | MER-017 | Keep v095 Agent Projects. Replies cite records. Isolation and persistence tests |
| MER-019 | — | Remove the duplicated legacy overview from the dashboard (replaced by an activity link). One "Demo controls" disclosure for persona/org switch, resets and build info. Fold r12/r13 wrappers into in-place functions |
| MER-020 | all | Mobile menu collapse, button variants (primary/secondary/destructive) on existing tokens, modal focus/Escape, 6 widths without page overflow, axe 0 serious/critical |
| MER-010 | all | Commit-bound results, docs sync, Preview smoke, CEO report |

## Test plan

- The existing 95 E2E checks + 9 middleware checks stay. Tests are updated only where the approved spec changes behaviour (e.g. "Valid" → date and evidence columns), and each update is named in the report.
- New tests carry the appendix IDs: ONB, DOC, AUTH, CN, TASK, AI, UX, SEC, REG, plus scenarios A–G and the P0 acceptance lists. A traceability map links each ID → MER ID → test function.
- Widths 360/390/768/1024/1280/1440. Critical paths in EN/MS/JA. axe-core on key screens.
- Usability KPIs (SUS, completion rates) are **not measured**: they need real users.

## Risks

- The Preview cannot be opened until Ryo sets `DEMO_PASSWORD` and `DEMO_COOKIE_SECRET` (Preview scope) in Vercel. Production must get both before any future merge, or production will fail closed.
- Single-file app (430 KB) with legacy wrapper chains: every change is regression-tested.
