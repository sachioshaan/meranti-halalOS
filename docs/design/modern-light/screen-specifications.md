# Screen specifications — Modern Light

All screens share the shell (sidebar, demo bar, top header, page header). Layout patterns from the brief:

| Screen | Pattern | What changed (presentation only) | Status |
|---|---|---|---|
| Login | — | Light two-panel layout: white form panel, subtle neutral value panel; same role select, Enter / Create account buttons, disclosures and build info | IMPLEMENTED |
| Sidebar / header | Shell | Light sidebar, outline icons, active child in mint, collapsible rail (UI preference stored under `meranti-ui-sidebar`), phone drawer; header with breadcrumb, organization chip, language, dashed "Demo role" control, avatar, sign out | IMPLEMENTED |
| Dashboard | A | "Welcome back, <first name>" above the title; priority task card with left accent; My work buckets; compact KPI cards (value 30 px, no nested box); quick actions; Ask MERANTI collapsed | IMPLEMENTED |
| Applications, Ingredients, Documents & certificates, Renewals, Training, Source catalog | B | Unified tables (48 px rows, subtle header), status pills with dot + text, filters as segmented chips | IMPLEMENTED |
| Review Inbox, Import History, Imports, Connected sources | B | Same table/status system; row actions as small buttons; empty states with one primary action | IMPLEMENTED |
| Request detail (Connect) | C | Segmented Overview/Impact/Review; metadata grid; 7-step status track unchanged (no regrouping); current action panel; blocker panel | PARTIAL — 2-column main/context layout DEFERRED: the detail is rendered by workflow code as one block; splitting it safely needs markup changes inside workflow views |
| Audit & CAPA, QA & HE approvals, SKU impact | C | Consistent cards, tables, notices, empty states | IMPLEMENTED (layout of the CAPA board itself unchanged) |
| Sharing permissions, Evidence review, Delivery | C | Consistent forms; grant expiry label now associated with its input (a11y fix) | IMPLEMENTED |
| AI Assistant | — | Consistent cards and chips; "can / cannot / in this demo" panel unchanged; simulated label kept | IMPLEMENTED |
| Organization & Settings | — | Consistent forms and tables | IMPLEMENTED (view/edit grouping unchanged) |
| Onboarding | D | Same 5-stage bar and 7 internal steps; tokens, 40 px buttons, consistent cards | IMPLEMENTED |
| Demo tools | — | Grouped under "Demo only" in the sidebar | IMPLEMENTED |

Demo disclosure: the global demo bar now carries every limit (synthetic data, browser-only, no secure multi-tenant service, no real OCR/AI, no authority connection, no official submissions); the identical page-level notice is no longer repeated under each title. Demo controls remain on every screen, collapsed.
