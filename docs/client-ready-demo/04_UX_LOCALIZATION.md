# 04 · UX, localization and brand (Package C, targeted)

Visual foundation: Modern Light v2 unchanged. No new theme, no new navigation, no removed module.

## Before / after screenshots
Same fixtures, same identities, same widths (Chromium emulation; not real devices). Generated with `node tests/cr-screens.mjs <dir>` against main 36b4a51 (`screenshots/before/`) and the candidate (`screenshots/after/`).

| Screen | What changed | Files |
|---|---|---|
| Login | Role cards show canonical company (Harbor Foods, platform operator, OEM/Brand names) | `login-{1440,768,390}.png` |
| Procurement dashboard (Nora) | No HE review as *Today's priority*; item moves to *Waiting for others* with responsible roles | `dashboard-procurement-*` |
| Procurement requests | *Create Buyer Request* enabled | `request-procurement-*` |
| R&D requests (Irfan) | Disabled button now explains who may create a request and the user's role | `request-rnd-*` |
| Operator dashboard (Sachio) | Header shows *MERANTI platform (demo operator)* instead of Evergreen Ingredients | `dashboard-operator-*` |
| Harbor HE (Hana) | Unchanged behaviour; label consistency | `dashboard-harbor-he-*` |
| Standard import | Per-route *Read in this demo / Not read / Limits* panel | `import-standard-*` |
| Dashboard in BM | More strings in Malay | `dashboard-bm-*` |

## Interaction changes
- Error notices are `role="alert"`, stay 8 s, and are removed on navigation, identity change, reload or a later successful action; success notices stay 4 s and survive a navigation raised in the same action.
- Disabled actions carry a visible reason (Buyer Request).
- "Action required" lists only what the signed-in identity may do; everything else is "Waiting for others" with the role(s) that can act.

## Localization audit (PM-A07)
Method: the built-in `__mxI18n` auditor records every dictionary miss while each of the 15 identities opens every visible navigation tab in BM (`tests/client-ready.e2e.mjs`, CR-A07-1; output `tests/results/client-ready-ms-missing.json`).

| | Baseline | Candidate |
|---|---:|---:|
| Untranslated BM strings (15 identities × all tabs) | 319 | 0 |
| Draft BM entries added | — | 354 (+5 in the layer) |

Limits: strings only reached inside modals, after deep multi-step actions or in dynamically built sentences may still fall back to English; JA uses inline pairs and was not re-audited string by string. **Native-speaker BM and Halal terminology review (HE, IHCS/HAS, Sertu, NCR, CAPA, Processing Aid…) is VALIDATION REQUIRED — no sign-off is claimed.**

## Accessibility
Existing axe checks in assistant-fix still pass. New: error alert role; reasons for disabled controls. Keyboard focus order and contrast were not re-audited for every screen in this pass.

## Brand (F037)
Authentic CEO-approved Tanggam master asset: **not available** in Notion/Drive/repos searched in earlier work; not re-searched here. The textual MERANTI wordmark placeholder stays; no logo was recreated.
