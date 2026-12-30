# 04 UX acceptance (PM-201/202/203/208/209/211, PM-207 logo)

Screenshots (Chromium, deviceScaleFactor 1, fresh synthetic session, Aina / HE / Nusantara Foods, EN):
`screenshots/before/*` = main `8fab00a`; `screenshots/after/*` = candidate. Widths 1440, 768, 390, 360.

| Surface | Before | After | Test |
|---|---|---|---|
| Assistant home | Retrieve card with 3 buttons; "Step" column shows a number | 1 primary CTA per card + outcome line + "Three methods" note; resume rows with step name, "Step n / N", state pill, record, updated, one Resume | AS-01a, AS-02 |
| Retrieve chooser | — | `assistant-chooser-*.png`: dialog with the 3 routes, explanation per route, disabled-with-reason when the role cannot use it, Cancel; Escape and focus trap | AS-01b–d, AS-05, AS-06a |
| Application readiness | 12 lines of "Done/Open" with plain-text fixes | progress bar, Next action button, Action required list (missing, who can act, Go to tab), Completed collapsed; return banner on the target tab | APP-01/02/03/06 |
| HDI review | one table of all items | filter bar with counts and overlap note; defaults to "Needs a decision" | HDI-UX01–03 |
| Dashboard | priority repeated as a card in My work | reference line "↑ Today's priority: …" (same count), compact empty lanes | DASH-01/02 |
| Connect request | "Current action" + waiting text | position badge first: You can act now / Waiting for … / Blocked / Completed | CON-UX01 |

## Predicate parity (APP-01)

`cxReadyModel(a)` is built from `rsReadiness(a)` only. For all five Nusantara applications in the fixture the id list and
`ok` flags are identical (APP-2409 6/12, APP-2410 6/12, APP-2408 5/12, APP-2409-L 5/12, APP-2410-L 5/12), and the
headline count matches the old one. No predicate was added, removed or defaulted to complete.

## Language

New strings: EN, JA (written with the feature) and BM (draft dictionary entries; **native review not done**).
PM-209a switches EN → BM → JA → EN → BM with a workflow in progress: one session, same step, step names localized
(`Records` / `記録の選択`), no recorded BM miss for the new strings. The R2 client-ready BM dictionary audit checks still pass.

## Accessibility

PM-209b runs axe-core (WCAG 2.0/2.1/2.2 A+AA tags) on the chooser dialog, readiness checklist, return banner, dashboard,
Connect position and scoped checklist in EN/JA/BM: 0 violations. The first draft dimmed the de-duplicated dashboard line
(opacity) and failed colour contrast in three existing axe suites; it was changed to a border marker and those suites pass.
Keyboard: chooser focus moves to the first route, Tab stays inside, Escape closes and returns focus. Readiness links move
focus to the target declaration field. Automated scan only: no formal accessibility certification, no screen-reader session.

## Browsers and devices (PM-211)

| Browser | State |
|---|---|
| Chromium 158 (Playwright, headless) | Tested (all suites) |
| Firefox, WebKit, Edge | **BLOCKED**: not installed in this environment; installing other browser builds is not permitted here. Run `npx playwright install firefox webkit` and the suites on a developer machine or CI. |
| Real phones/tablets | Not tested (emulated widths only) |
| Human UAT | Not performed. Gate B stays HOLD. |

## Logo (PM-207): APPLIED from the Notion brand guideline (2026-12-23)

Trigger: Ryo (CEO), 2026-12-23 13:35 MYT: "公式ロゴ：承認済みの素材が必要です。→Notionを確認" (the approved asset is to be taken from Notion).

Notion locations checked on 2026-12-23:
- Brand Guideline → "Ver 0.0" page = **MERANTI Brand Guidelines Ver.0.1** (2026-11-20, page status DRAFT/PROPOSED). Defines the
  Tanggam mark (8-unit grid 104×76, Forest #213F35 = OS, Copper #B08055 = Connect, square peg, small-size master, clear space,
  minimum sizes) and links its web version (claude.ai artifact "MERANTI Brand Guidelines") with the logo specimens.
- The page names a "MERANTI_Tanggam_Logo_Pack (SVG and PNG)" but **no files are attached in Notion**; workspace search for the
  pack found nothing.
- Governance table on the same page: "Logo (Tanggam) | Selected direction | Legal check; final artwork sign-off".
- Corporate Website Ver 1.0 page: use the official-for-design Tanggam artwork master, not a redraw.

Asset used: the guideline's own SVG specimens, byte-identical to `meranti-website/public/brand/logos/` (already live on the
corporate site): `public/brand/MERANTI_horizontal_fullcolour.svg` (login, welcome/setup, shell header),
`MERANTI_symbol_fullcolour.svg` (collapsed sidebar), `MERANTI_symbol-small-master_fullcolour.svg` (favicon). Files are copied
as supplied; nothing was drawn, recoloured or redrawn. The "OS | Connect" product labels next to the logo are unchanged.
Implementation: `cxBrand()` in `public/client-ready/cx.js` (presentation only, runs after `render`); test PM-207 in
`tests/experience.e2e.mjs`; modern-light-v2 V2-09 now accepts the placeholder **or** the official asset.
Screenshots: `screenshots/logo/` (1440 and 390).

Still open (CEO/brand owner): the guideline itself is Ver.0.1 DRAFT with legal check and final artwork sign-off pending. If the
signed-off Logo Pack differs, replace the three files in `public/brand/` (no code change needed).
