# UX layer r12 — toward Ver.0.10.0 (preview only)

Spec: "MERANTI — UI/UX全面改善マスタープロンプト". Built on top of the r11 engineering corrections (PR #4). There is no visual redesign. New elements reuse the existing colours and components until Brand/Creative delivers a design system.

## Audit findings → changes

| # | Finding (before) | Change in r12 |
|---|---|---|
| 1 | The sidebar mixed business work, demo tools (scenarios, pilot) and technical labels ("Data Intelligence", "AI Agent Projects") | `mxNav()`: Home · Halal Operations · MERANTI Connect · Data & Intelligence · Organization. **Demo tools** sit last, under a "Demo only" label |
| 2 | Menus were the same for every buyer role | Role-based: supplier, distributor and administrator never see buyer-private menus. Data & Intelligence items depend on `mxCan` |
| 3 | The dashboard was a module overview: what to do next was unclear | `mxDashboard()`: Today's priority (why / due / target / Start task), My work in 4 buckets (Action required, Waiting for others, In progress, Completed), Important alerts, clickable KPIs, role quick actions. The old overview is kept, collapsed |
| 4 | There was no single place for certificates, and validity was free text | New **Documents & certificates** tab. Validity is computed from the expiry date on the viewing day: Valid / Expiring soon (≤ 90 days, `MX_POLICY`) / Expired / Review required / Unknown. Each row has a next action. It never implies official recognition |
| 5 | A Connect request showed only a status string, and blocked actions failed with a toast | `mxRequestDetail()` on every Connect tab shows: the parties, the current responsible role and company, the next action, a 7-step timeline (`aria-current`), and **why it cannot proceed + how to resolve**. Covered reasons: supplier approval pending, permission not granted / revoked / expired, document expired, new version requires review, recipient relationship inactive, mapping not validated, QA required before HE |
| 6 | Onboarding showed "Step n / 7" with internal names | The header shows "Stage X of 3: Create your workspace / Set up your work / Start using MERANTI". The import step starts with 3 choices: sample data, import existing, continue empty |
| 7 | EN / JA only | **Bahasa Melayu** (`BM`) switch. A draft dictionary covers navigation, dashboard, onboarding and common actions. Strings not in the dictionary fall back to English. **Native review is needed before customer use** |
| 8 | Accessibility gaps | Skip link, `main` landmark, `aria-current` on navigation, `aria-pressed` on language buttons, a polite live region for toasts, `:focus-visible` outline, decorative icons `aria-hidden` |
| 9 | Supplier renewals were hard-coded to SUP-A | They use the acting supplier's own products |

## Tests

`tests/demo.e2e.mjs` group UX (UX-01 … UX-11, UX-ERR) covers: navigation per role, dashboard buckets, supplier priority, the validity calculation, the certificates view, request detail and blockers, BM/JA switching, the accessibility basics, the onboarding stages and start options, and mobile overflow at 390 px. Full suite: **89 / 89**.

## r13 additions

| # | Change |
|---|---|
| 10 | Breadcrumb shows the menu group and page (`Halal Operations / Audit & CAPA`) instead of "Integrated Product Journey" |
| 11 | The home page heading is "My dashboard". The demo company/role switcher and workspace banner are collapsed into one "Demo perspective" line, so the dashboard comes first, also on mobile |
| 12 | **CAPA guide** on Audit & CAPA: six steps (finding → impact → root cause & plan → effectiveness evidence → QA verification → HE closure), with the responsible role and a Continue button for that role only. There is an explained empty state |
| 13 | **AI Assistant** intro: what it can do, what it cannot do (approve, submit, share or certify), and that replies are simulated. Three suggested questions |
| 14 | **Data onboarding** guide: the current step (x / 5) in plain words, counts (staged / need review / approved / published), and the rule that nothing becomes a record without human approval |
| 15 | **WCAG 2.2 AA**: muted text, table headers, the demo banner and language buttons were darkened within the same hues to pass contrast. 12 selects gained accessible names. axe-core finds 0 serious/critical violations on 10 key screens (test UX-16) |

Full suite: **95 / 95** (`npm i` installs `axe-core` as a dev dependency for UX-16). Middleware: 9 / 9.

## Known limits / next

- BM covers the main screens only; long help texts stay English. Native review is needed.
- axe-core checks automated rules only. A manual screen-reader pass and keyboard-only walkthrough by a person is still recommended.
- Visual design is unchanged pending the Brand/Creative design system.


---

## Ver.0.10.0 candidate (r14) update — 2026-12-07

r14 completes the 0.10.0 UX scope inside the existing visual identity (colours, fonts and logo unchanged): request workspace, certificate three-dimension model, task ranking and alerts, CAPA 7 steps, Ask MERANTI per screen, relationships, Demo controls, mobile menu, dialog keyboard handling, widths 360–1440 tested, axe-core: 0 serious/critical on 8 new screens + 10 baseline screens. Usability KPIs: **not measured**.
