# Screen inventory and feature parity — baseline (r13, `4c29f52`) vs Ver.0.10.0 candidate (r14)

"Kept" = same function reachable from the same menu. Every menu entry is opened automatically by REG-01 (Buyer HE) and the role checks UX-01/UX-02 of the regression suite.

| Area | Baseline | r14 | Parity |
|---|---|---|---|
| Password page | Shared password, fallback `1124`, 7-day cookie | Fail-closed, signed 12 h session, rate limit | Changed (security) |
| Welcome / demo login | Role cards, Create account, Explore sample | Same | Kept |
| Registration steps 0–3 | 7-step flow, 3 stage labels | Same + what/why/next errors + scheme applicability note | Improved |
| Step 4 import | Start options (r12 wrapper) + uploads (PDF/PNG/JPG/TXT/CSV/JSON) | Start options rendered in place; + XLSX; Mode C message; duplicate refusal | Improved |
| Step 5 review | Company block + list of staged rows | Sections A–E; reclassify, match, confirm, reject, defer | Improved |
| Step 6 activate | Activation string "Core Activated" | "Setup Ready" + derived activation panel | Changed (model) |
| Dashboard | Priority, 4 buckets, KPIs, collapsed full legacy overview | Priority with due/owner/record/done-when, activation panel, buckets with simulated reminders, data-driven alerts, KPIs with filter parity, quick actions, Ask MERANTI; legacy overview removed | Improved / one panel removed by spec |
| My tasks & approvals | v04 work view | Same | Kept |
| Notifications & activity | v02 inbox | Same (renamed in menu from "Notifications & search") | Kept |
| Applications | Table | + scheme label, readiness count, VALIDATION REQUIRED note, Ask MERANTI | Improved |
| Ingredients & products | v04 records | Same | Kept |
| Documents & certificates | Validity chip (Valid / Expiring / Expired) | Date status, evidence review, issuer/scope columns; filters with counts; policy window; detail panel with review form and history | Changed (model) |
| Renewals, Training | v05 views | Same | Kept |
| Audit & CAPA | 6-step guide + legacy board | 7-step guide with severity/assignee/due + legacy board + Ask MERANTI | Improved |
| Evidence requests (Connect) | Request detail card + workflow forms | Request workspace (header, section tabs, projected progress with branch states, current action checklist, blockers, related records, activity timeline) + same forms; renewal pre-fill | Improved |
| Evidence review / Permission / Delivery / Impact / QA & HE review | v02 views | Same views below the workspace | Kept |
| Data onboarding | v07 + import guide (r13 wrapper) | Same content wired in place; CSV + XLSX file | Improved |
| Connected sources | v095 | Same | Kept |
| AI Assistant | v095 Agent Projects + intro | Same (`mxAgentAsk` for suggested questions) | Kept |
| Organization | v02 setup | + Business relationships (invite / accept / decline / revoke) | Added |
| Demo tools | Scenario tests, Pilot lab | Same, still separated at the end of the menu | Kept |
| Demo perspective | Collapsed switcher + reset buttons in page header | One **Demo controls** disclosure: company, role, resets, build info | Consolidated |
| Mobile | Wrapped side menu | Collapsible menu button < 760 px; header wraps < 1 100 px | Improved |
| Dialogs | Click-out / close button | + focus moves in, Tab trapped, Escape closes, focus returns | Improved |

Removed on purpose: the duplicated "Full workspace overview" panel on the dashboard (MER-019). Nothing else was removed. The r06 menu builder remains in source as `visibleNavR06` (not used).

Before / after screenshots: `docs/v0.10.0/baseline/screenshots/` (before) and `docs/v0.10.0/after/` (after, 1440 px and 390 px).
