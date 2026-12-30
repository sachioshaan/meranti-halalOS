# 02 Issue & traceability register (PM-200–212)

States: **DONE** (implemented + automated test on the candidate) · **PARTIAL** (part implemented, rest listed) ·
**NOT DONE** (no change this sprint) · **BLOCKED** (external dependency). "Tested" means automated browser test in this
repository, never human UAT, legal validation or expert review.

| ID | Sev (demo) | State | What changed | Tests | Remaining risk / decision |
|---|---|---|---|---|---|
| PM-200 Baseline | P0 | DONE | SHAs verified, 550/550 re-run at base, PM observations reproduced, owner map (01) | logs/baseline-8fab00a | AGENTS.md absent |
| PM-201 Assistant | P0 | DONE | One primary CTA per card + outcome line; Retrieve chooser (dialog, focus trap, Escape, Cancel, mobile) with the 3 existing routes; opening creates nothing; resume list with named step, "Step n / N", review/waiting state, record, updated | AS-01a–d, AS-02, AS-02b, AS-05, AS-06a, PM-209a/b | Desktop "return to exact related object" after completion relies on the existing per-workflow buttons (unchanged). Contextual entry points from OS/Connect pages into Assistant inputs not added (no new grants). |
| PM-202 Readiness | P0 | DONE | Overview checklist: progress bar, next action, Action required (missing, who can act, Go to tab/field), Completed (collapsed); return banner on the target tab (incl. Training and Audit & CAPA); tab bar scrolls on narrow screens | APP-01 (parity on 5 apps), APP-02 (every open item clicked), APP-03, APP-06a, APP-06b, J1 | Focus lands on the declaration field; evidence rows are not individually focused (tab only). |
| PM-203 HDI review | P0 | PARTIAL | Exception-first filter bar (Needs a decision, Conflict, Missing, Expired, Exact match, All) with counts from staged items, overlap note, honest empty state; filters never change decisions or open the gate | HDI-UX01, HDI-UX02, HDI-UX03; existing m1211 73 (scenarios A–E, parsers, rollback) | Desktop split list/detail view and mobile list→detail→decision flow **not implemented** (table kept). Upload/extract/preview unchanged. |
| PM-204 Journeys | P0 | PARTIAL | J1 renewal run end to end in one session (see 05); J2/J5 partial; J3/J4 rely on existing suites | J1, J2, J5, CON-UX01; v010/m309/assistant suites | J1 step 5 (supplier evidence via Connect) and Browser Connector mock fill are not inside the J1 run; J3 and J4 not run as one contiguous journey. |
| PM-205 Data ownership | P0 | PARTIAL | Checklist answers per organization (schema-versioned idempotent migration, originals kept, others start empty); committee, Users & roles and CSV exports scoped to the active organization; operator cannot change or export company data | DATA-01, DATA-02, DATA-03, J6b | DATA-04/05/06 rely on existing tests (stale approval: restore-core + J1; cert supersede: assistant-fix; import rollback: m1211). Regulatory references stay shared read-only training content. IHCS/HAS drafts are templates. No server-side enforcement (browser demo). |
| PM-206 Role/scheme matrix | P0 | PARTIAL | 15 identities: own organization, non-empty navigation, request permission only HE/Procurement, no forged-org checklist write; 9 schemes selectable with differentiated fields | J6a, J6b; CR-A01/A02/A03 (client-ready) | Per-role business action matrix (grant, deliver, publish, CAPA, OEM, restaurant) not re-run as one matrix; covered piecemeal by v010/m309/restore-core. |
| PM-207 Logo | P0 dep. | DONE (CEO pointed to Notion, 2026-12-23) | Tanggam SVGs from the Notion brand guideline (web specimens, same as corporate site) on login, setup, shell, favicon | PM-207 | Guideline Ver.0.1 still DRAFT; legal check / final artwork sign-off open (see 04). |
| PM-208 Dashboard & Connect | P1 / P0 roles | DONE | Priority de-duplicated in My work by task id (counts unchanged); empty lanes compact; Connect "You can act now / Waiting for … / Blocked: reason / Completed" | DASH-01, DASH-02, CON-UX01, PM-209b | KPI destination counts were not re-verified one by one this sprint (R2 A02 tests still pass). |
| PM-209 Language & a11y | P1 | PARTIAL | All new strings EN/JA/BM (BM = draft); language switching keeps the in-progress workflow; axe on 6 new surfaces × 3 languages = 0 violations | PM-209a, PM-209b; ML-09, UX-03, UX-16 | Native BM review not done; full interaction-level audit of every modal not done; no accessibility certification. |
| PM-210 Regulatory traceability | P1 | NOT DONE (prior matrix stands) | — | — | R2 10_HALAL_OPS_DISPOSITIONS remains the current disposition; no expert review; no new rule registry. |
| PM-211 Responsive & browsers | P1 | PARTIAL | New surfaces verified at 1440/768/390/360 (Chromium) | AS-06a, APP-06b, screenshots | Firefox/WebKit/Edge **BLOCKED**: only Chromium is installed in this environment and installing other browsers is not permitted here. No real devices. No human UAT. |
| PM-212 Track B | — | PARTIAL | Delta recorded in 06 (new override count, migration pattern) | — | No backend work (by design). Branch protection still unverified. |

Prior IDs carried: CR-D07 → PM-205 (partially fixed: checklist/committee/exports scoped). CR-D08 CSP unsafe-inline → open
(no new inline code added). CR-D09 overrides → +14 reassignments in cx.js (06). CR-D10 logo → applied from the Notion guideline (04). CR-D11 manual
Connector verification → still pending (no human walkthrough performed).

Test-file edits to existing suites (navigation only, assertions unchanged): `assistant.e2e.mjs` (AST-002 loop and RET path
click the chooser route), `assistant-fix.e2e.mjs` (local-file route and Retrieve path), `m1211-int/hdi.part.mjs`,
`m1211-screens.mjs` (open the chooser before the documents route), `client-ready.e2e.mjs` CR-A08-1 expected release
`MERANTI platform Ver 2.2` (CEO version rule).
