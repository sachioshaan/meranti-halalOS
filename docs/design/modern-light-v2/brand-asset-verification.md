# A. Brand Asset Verification Report — MERANTI Tanggam

**Result: VALIDATION REQUIRED — Original Tanggam SVG master or final artwork approval.** The logo was **not** replaced. All other v2 work continued.

## Sources checked (2026-12-08)

| Source | What was found | Usable as master? |
|---|---|---|
| Notion “MERANTI Brand Guidelines Ver.0.1” (page `41e9aeedcbe780fd8b84f27bb52f836a`, path MERANTI / Brand Guideline / Ver 0.0) | Full written specification (construction grid, lockups, colourways, clear space, misuse, palette, type). Section 10 names `MERANTI_Tanggam_Logo_Pack` (01_logo … 05_png). **No file attachment** on the page or its parent. | No — specification only |
| Notion parent “Brand Guideline” (`41e9aeedcbe780cea27edc17d7915266`) | Only links to Ver 0.0. | No |
| Notion workspace search `MERANTI_Tanggam_Logo_Pack` | Only the guideline page itself. | No |
| Notion “Website & Interactive Mock Spec Ver 1.0” | States the website mock intentionally uses a **text-only MERANTI placeholder** until final logo artwork is supplied. | Confirms asset absence |
| Web version of the guideline (claude.ai artifact linked from Notion) | Private page with specimens; not a delivered asset pack. | No — specimen, not master |
| Google Drive (title/full-text search “Tanggam”, “MERANTI_”) | Investor decks and financial models only. No logo pack. | No |
| Project files (`/mnt/project-files/`) | `deck-archive/*/generator/img/logo_h_rev.png`, `symbol.png` (PNG raster 416×304 / 1660×400) used by an earlier investor-deck generator. Provenance not recorded; PNG, not SVG; not identified as the approved master. | **No** — unknown provenance, raster |
| GitHub `Qbone1124/meranti-demo`, `Qbone1124/meranti-website` | No SVG/PNG logo assets (website has only the default `favicon.ico`). | No |

## Approval status (from the guideline itself)
- Logo (Tanggam): **Selected direction** — “Legal check; final artwork sign-off” outstanding.
- Palette and typography: **Proposed**.
- Company and product names: lead candidate / proposed, trademark clearance pending.

## What the Preview shows instead
- Sidebar, login and collapsed rail show **“MERANTI” set in text** (Inter SemiBold, wide tracking) with a sage divider and “OS · Connect”. It is **not** the outlined wordmark and is not presented as the logo: the element carries `data-brand-placeholder="true"` and the tooltip “Placeholder: the authentic Tanggam logo master has not been supplied (brand asset required)”.
- The previous square “M” mark was removed. The collapsed rail shows a plain text “M” (same placeholder flag).
- No favicon/app icon was added (no authentic small-size master available).

## To unblock
Provide `MERANTI_Tanggam_Logo_Pack` (SVG masters: horizontal, stacked, symbol, small-size master, product pieces) and confirm whether the artwork is CEO-approved final or a proposed specimen. Integration points are ready: `.ml-brand` (sidebar), `.ml-wordmark-short` (collapsed rail, needs symbol / small-size master ≥16 px), `.login-brand-large` (login), `.reg-logo` (onboarding), favicon.
