# CHANGELOG — Onboarding Studio v0.0 → v0.1

## Honest note on the baseline

As the change request warns, **the confirmed v0.0 source (commit/hash) was not supplied**. The HTML referenced in conversation, `MERANTI_Demo_Ver_0_7_Guided_Onboarding(1).html`, contains many main-app features and has not been confirmed to be v0.0. This document therefore lists **what v0.1 implements**, and marks presence in v0.0 as "unconfirmed". Nothing unconfirmed is treated as "already implemented in v0.0".

- v0.1 baseline: `public/onboarding/` in `Qbone1124/meranti-demo` (added by this PR). The only existing files changed are `vercel.json` (/onboarding redirect) and test scripts in `package.json`. `middleware.js` is untouched.
- Main demo Ver.0.6 / 0.9.5 (`public/index.html`): **unchanged**.

## G0 gap assessment (conformance to the change request)

| Change request item | v0.0 | v0.1 | Notes |
|---|---|---|---|
| Left navigation limited to 8 screens (§2) | Unconfirmed | ✅ | UI-01 to UI-08 only |
| Always show: where you are, next step, open items, why blocked, how to fix | Unconfirmed | ✅ | Guide bar at the top |
| Save and resume | Unconfirmed | ✅ | localStorage, restored on reload (T02, E2E) |
| English + Japanese (P0), Malay extension point (P1) | Unconfirmed | ✅ / placeholder | `js/ui/i18n.js` |
| Central policy for both display and execution | Unconfirmed | ✅ | `allow()`, negative tests T03/T27/T29 |
| CSV RFC 4180, encoding, column-count checks | Unconfirmed | ✅ | T05/T06 |
| Real XLSX parsing | Unconfirmed | ✅ (P0 met) | Formulas not evaluated, macros refused, external links ignored (T07) |
| Explicit extraction simulation on text-PDF samples | Unconfirmed | ✅ | T08 |
| Manual entry | Unconfirmed | ✅ | T09 |
| Import Job / Source Ref / Row Provenance / Staged Record / Validation Issue / Review Decision / Published Entity / Change Event / Task / Audit Event | Unconfirmed | ✅ | ARCHITECTURE.md |
| Duplicates (in job, vs master), expiry, fuzzy matching, no auto-merge | Unconfirmed | ✅ | T10–T13, T20 |
| QA verification separate from HE approval, hash re-check | Unconfirmed | ✅ | T04, T14 |
| Dependency-safe publish, idempotency, partial success, retry | Unconfirmed | ✅ | T17–T19 |
| Core Activated only after the task is completed | Unconfirmed | ✅ | T21/T22 |
| Re-import / revision / impact re-evaluation / reversal | Unconfirmed | ✅ | T23–T26 |
| Automated tests, failure reasons, reproduction steps | Unconfirmed | ✅ | TEST_REPORT.md |
| Drive/Dropbox limited-folder UX (P1) | Unconfirmed | Simulated only | Sync failure and retry are simulated |
| Full journeys for Supplier/Distributor/OEM/Food Premises (P1) | Unconfirmed | Not implemented | Design notes only (ARCHITECTURE.md, Future) |

## Added in v0.1

### Screens
- UI-01 Company & Facility (draft/confirm, add facility)
- UI-02 Data Discovery (sources, data kinds, range, owners; Org Admin scope approval; simulated Drive/Dropbox sync)
- UI-03 Import Center (CSV/XLSX, built-in sample, sample downloads, PDF samples, manual entry, duplicate-job prevention, re-import)
- UI-04 Classify & Extract (header → field mapping, row classification, provenance/method/uncertainty, PDF source text)
- UI-05 Data Quality Review (side-by-side source, per-issue decisions, edit, reject, defer, QA verify, decision history)
- UI-06 Relationship Mapping (Ingredient ↔ Supplier Product, Ingredient ↔ SKU, SKU ↔ Application, BOM coverage confirmation)
- UI-07 Publish & Activate (HE approval, diff by dependency group, publish, simulated write failure, first task, activation status)
- UI-08 Migration Console (job history, retry, publish runs, change events, reversal request/approval, CSV export, audit log with hash-chain check)

### Domain and security
- `policy.js`: role × action table, membership / target-organisation / segregation-of-duties checks
- `service.js`: every state transition, validation, publish and reversal (with audit events)
- `csv.js` / `xlsx.js` / `zip.js`: in-house parsers (no dependencies, zip-bomb limits)
- `adapter.js` + `DOMAIN_CONTRACT.schema.json`: output contract for future main-app integration (never sent)

### Changes to existing files
- `vercel.json`: `/onboarding` → `/onboarding/` redirect (security headers come from the site-wide rules on `main`).
