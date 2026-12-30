# C. Screen-by-Screen Redesign Report — Modern Light v2

Screenshots are real renders of the local build (`tests/ml-screens.mjs`): **before** = PR #9 head `d14d403`, **after** = this branch. Same synthetic data and steps for both. Files: `screenshots/before/NN-*.png`, `screenshots/after/NN-*.png`.

| # | Screen | Existing issue | Change | UX rationale | Function retained | Test |
|---|---|---|---|---|---|---|
| 01 | Login | Build info, two notices and demo copy crowded the form; logo area used a coloured text pretending to be a logo | Placeholder wordmark (flagged), build info in a “Build information” disclosure, mandatory brand disclaimer on the visual panel, Ivory visual panel, Copper eyebrow | Form first; technical detail on demand | Role select, Enter demo, Create account, Continue onboarding; both safety warnings kept visible | V2-09, VER-01 |
| 02/15 | Dashboard | Demo controls between title and work; priority card very tall; KPIs below the fold | Demo controls moved to header; priority + KPI summary in one first row; alerts before My work; tighter page header | Answer “what now / what’s waiting” in the first viewport | Same priority algorithm, items, buckets, alerts, KPIs (clickable), quick actions, Ask panel | V2-06, UX-15 |
| 03 | Collapsed sidebar | “M” square mark looked like an official logo | Plain text placeholder; icon rail unchanged with labels | No false brand claim | Collapse preference (UI key only) | ML-06 |
| 04 | Review Inbox | Page title repeated as card title | Duplicate card title visually hidden (kept for screen readers); Verify emphasised over Exclude | Less repetition; clear action priority | Verify / Exclude / disabled rules and validation issues unchanged | m309 DATA checks |
| 05/13/16 | Connect request detail | Long single column: metadata, 7-step chips, current action, blockers, related, activity, then the actual work | Two columns: **main (~71%)** = title, section tabs, current action, blockers, section controls; **context (~29%)** = status, parties, responsible party, due date, version, vertical 7-step progress, related records, activity | Work and the reason it is blocked are together; context stays visible | All 7 statuses, actions, reminders, grants/delivery/review controls and permissions unchanged | V2-07, UX-07, v010 scenarios |
| 06 | Applications | (Read-only summary — functional gap, see Core Halal OS restore) | Inherits header/sidebar/table polish only | Out of v2 scope (no logic change) | — | REG-01 |
| 07 | Onboarding | Save progress / Save & exit on a separate row competing with Continue | One action bar: Back · Save progress · Save & exit · **Continue** (primary, last); onboarding header uses the placeholder wordmark style | Progression dominant; saving grouped | All four actions, step logic and saved-state text unchanged | V2-10, studio, onboarding e2e |
| 08 | Supplier dashboard | Same header/demo duplication | Same dashboard first row with the supplier’s KPIs | Role-specific data preserved | Supplier tasks and KPIs | V2-06 (HE), REG |
| 09 | Certificates | — | Inherits palette, table and header changes | Consistency | Filters, detail selection | UX-03 |
| 10 | Mobile dashboard | Header controls stacked in 4 rows; demo controls card; priority ~600 px down | Brand + Menu row, one tools row, 1-line demo strip; priority starts ≈280 px | Content first | All controls still reachable (language, demo, account) | V2-11, UX-11 |
| 11 | Mobile navigation | Every child link of every group listed | Top-level groups; active group open; others expand on demand; 44 px targets | Scannable drawer | Every destination still in the menu | V2-11, ML-10, UX-01 |
| 12 | Japanese | — | All new shell copy has Japanese | — | Language switch keeps form values | UX-02, I18N-02 |
| 13 | Malay | — | New shell copy added to the Malay **draft** dictionary | Native review still required | — | UX-08 |
| 14 | Demo controls open | Inline card in page content | Header popover with identity (switchUser), acting company/role, resets, build info; Escape / outside click closes | Separate demo from ordinary work | Same element (`details.mx-persp`), ids and handlers | V2-02, V2-08, UX-15 |

## Not done in v2 (reported, not hidden)
- Authentic Tanggam logo, favicon, app icon — blocked (brand asset required).
- Application detail layout — the Applications area is still a read-only summary; this is the functional regression handled by the Core Halal OS restoration, not a visual task.
- Inter / Noto Sans JP not self-hosted.
- Breadcrumb can wrap at 1100–1360 px for long organisation names (unchanged from v1).
