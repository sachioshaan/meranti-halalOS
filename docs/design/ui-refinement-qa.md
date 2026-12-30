# UI refinement QA — M309

Run on the candidate with `tests/serve.mjs` (vercel.json CSP applied), Playwright Chromium.

## Responsive (horizontal overflow = scrollWidth − innerWidth, px)
Screens: HE dashboard, QA Review Inbox, HE Import History, Supplier requests, Food Premises dashboard.

| Width | 360 | 390 | 768 | 1024 | 1280 | 1440 |
|---|---|---|---|---|---|---|
| Overflow (all 5 screens) | 0 | 0 | 0 | 0 | 0 | 0 |
Page errors: 0 at every width. Existing suites also cover 360–1440 (v010 UX-01, studio ST-14).

## Accessibility (axe-core, WCAG 2 A + AA)
| Screen | Before fix | After fix |
|---|---|---|
| HE dashboard | 0 | 0 |
| Review Inbox | 4 × color-contrast (warning pill 4.1:1) | 0 |
| Import History | 1 × color-contrast | 0 |
| Supplier requests | 0 | 0 |
| Food Premises dashboard | 0 | 0 |
Keyboard/landmarks: covered by regression UX-09 (skip link, main landmark, aria-current, live region, no positive tabindex) and UX2 axe checks.
Manual screen-reader testing: NOT PERFORMED.

## Localization
EN and JA: all new labels translated (test IA-10). BM: navigation labels machine-drafted (VALIDATION REQUIRED); Review Inbox /
Import History body text falls back to English in BM.

## Screenshots (genuine, captured from local runs)
`screenshots/before-*.png` (309541e) and `screenshots/after-*.png` (candidate): dashboard, certificates, supplier home at 1280;
Review Inbox at 1280 and 390; Food Premises home at 1280.
