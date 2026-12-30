# Visual regression report — Modern Light

Captured with Playwright Chromium from local servers applying `vercel.json` headers: **before** = production commit `ca692a7`, **after** = this branch. All images are real captures (`screenshots/before`, `screenshots/after`), 1440 px unless the name says otherwise.

| # | Screen | Before | After | Notes |
|---|---|---|---|---|
| 01 | Login | before/01-login-1440.png | after/01-login-1440.png | light value panel; same controls and disclosures |
| 02 | Dashboard (HE) | before/02 | after/02 | light sidebar, greeting, compact KPIs |
| 03 | Documents & certificates | before/03 | after/03 | table/status system |
| 04 | Applications | before/04 | after/04 | no repeated synthetic notice |
| 05 | Data Management › Imports | before/05 | after/05 | — |
| 06 | Review Inbox (QA) | before/06 | after/06 | status pills with dots, small row buttons |
| 07 | Connect request detail | before/07 | after/07 | segmented tabs; 7-step track unchanged |
| 08 | Audit & CAPA | before/08 | after/08 | — |
| 09 | Organization & Settings | before/09 | after/09 | — |
| 10 | Supplier dashboard | before/10 | after/10 | supplier navigation unchanged |
| 11 | Onboarding stage 1 | before/11 | after/11 | same 5 stages |
| 12 | Mobile dashboard 390 | before/12 | after/12 | compact header |
| 13 | Mobile navigation 390 | before/13 | after/13 | drawer overlay |
| 14 | Collapsed sidebar | — | after/14-collapsed-sidebar-1440.png | new UI preference |
| 15 | Japanese | — | after/15-japanese-certificates-1440.png | line breaking OK |
| 16 | Bahasa Melayu | — | after/16-malay-ai-assistant-1440.png | longer labels wrap cleanly |

Additional review: all 43 navigation destinations for HE, Supplier QA and Distributor Operations were captured at 1280 px and reviewed as contact sheets (not committed): no clipped text, overlapping controls or broken layouts found.
Automated: horizontal overflow 0 px on 12 screens × 6 widths (ML-11); 0 page errors (ML-00).
Known visual limitations: header breadcrumb wraps to two lines for long page names between 1100–1360 px; the request detail is not yet two-column (see screen-specifications).
