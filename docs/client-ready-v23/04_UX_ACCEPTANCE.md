# 04 UX acceptance

Same script, same fictional data, before `8ea43ce` and after the candidate: `npm run screens:v23`.

| Screen | Before | After | Change |
|---|---|---|---|
| Dashboard | ![](screenshots/before-dashboard-1440.png) | ![](screenshots/after-dashboard-1440.png) | Numbers open the exact list; real renewal candidate |
| Readiness | ![](screenshots/before-readiness-1440.png) | ![](screenshots/after-readiness-1440.png) | Exact record; Assistant actions on the application |
| Document review | ![](screenshots/before-hdi-review-1440.png) | ![](screenshots/after-hdi-review-1440.png) | List and detail instead of one wide table |
| Supplier request | ![](screenshots/before-connect-request-1440.png) | ![](screenshots/after-connect-request-1440.png) | Reason, linked application, preview, duplicate check |
| Document review, phone | ![](screenshots/before-hdi-review-390.png) | ![](screenshots/after-hdi-review-390.png) | List first, then detail |

## Clicks from the dashboard to the start of the work (counted from the test script)

| Task | Clicks |
|---|---|
| Start the priority renewal | 2 (Start task, Renew) |
| Request a renewed certificate | 3 (alert, row action, Create request) |
| New application | 3 with the menu group closed, 2 with it open, then the form |
| Assess a supplier change | 2 with the menu group closed |

## Checks

- Widths 1440, 768, 390 and 360: page overflow 0 on six captured screens, and on eight more in AT-16.
- Keyboard: dashboard cards can be reached with Tab and opened with Enter; chooser focus trap and Escape kept from Ver 2.2.
- Axe WCAG 2.2 A and AA: no violation on seven further screens in three languages. An automated scan is not a certification.
- Languages: Japanese and Malay on eight tabs without leftover English in the new texts. Malay is a draft.
- Not done: user test, native Malay review, real phones, screen reader session.
