# MERANTI Onboarding Studio v0.1 (prototype)

> **DEMO / SYNTHETIC DATA / NO LIVE API / NOT CERTIFICATION DECISION**
> Fictional companies, documents and people only. Do not enter real customer data, real certificates or personal data.

A standalone onboarding prototype. A company turns CSV / XLSX / sample PDFs / manual entry into **reviewed, structured data** and completes its first halal-management task. It is not connected to the MERANTI main demo (Ver.0.6 / 0.9.5) and changes none of its code.

- Hosted at: `https://meranti-demo.vercel.app/onboarding/` (same site settings as the main demo: open by default, password page only if `DEMO_PASSWORD` is set)
- Source: `public/onboarding/` (screens and domain logic), `onboarding-studio/` (tests, docs, scripts)
- The 0.9.5 demo (`public/index.html`) is unchanged.

## How to run

| Option | Steps |
|---|---|
| Hosted | Open `https://meranti-demo.vercel.app/onboarding/` (enter the demo password if one is set) |
| Local | From the repository root: `npx serve public` (or `python3 -m http.server -d public 8080`) → `http://localhost:8080/onboarding/` |

No build step (plain ES modules). No external libraries, CDNs or network calls (CSP `connect-src 'none'`).

**Supported browsers:** current Chrome / Edge / Safari / Firefox (needs ES modules and `DecompressionStream('deflate-raw')`: Safari 16.4+, Firefox 113+). The UI opens in English; Japanese is available from the language menu.

## Reset

- Press "Reset demo data" (top right) twice to return to the fixture's initial state.
- Data lives only in the browser's `localStorage` (key `meranti.onboardingStudio.v0_1`). The main demo's stores (`D.v02` etc.) are never read or written.

## Fictional users (switch via Demo Operator)

| User | Organisation | Role |
|---|---|---|
| Aida | Kedai Rasa Demo Foods (Org A) | Organization Admin |
| Ben | Org A | Procurement / R&D |
| Chitra | Org A | QA / Halal Operations |
| Elena | Org A | QA (second QA, for segregation of duties) |
| Danial | Org A | Halal Executive (HE) |
| Farid / Grace | Second Demo Kitchen (Org B) | Org Admin / QA (for tenant-isolation tests) |
| Demo Operator | — | Simulator only; holds no organisation data rights |

The switcher at the top is a "Demo Operator (simulator)" control, not a production Super Admin. Every permission is decided by the central `allow()` (`public/onboarding/js/core/policy.js`), both for what the screen shows and for every action executed.

## What is simulated

| Item | Reality in v0.1 | On screen |
|---|---|---|
| Google Drive / Dropbox | No live connection. Folder sync success/failure is simulated | `SIMULATED` label |
| PDF extraction | Regex rules on the **text** of fictional sample PDFs. No OCR, no AI. Uploaded PDFs are not parsed | Method shows `SIMULATED, no OCR/AI` |
| AI / LLM | Not used | — |
| Publish target | In-browser fixture domain, not the MERANTI main store | Stated on the publish screen |
| Audit log | In-browser hash chain (detects edits; not tamper-proof) | Stated in the audit heading |
| Authentication | Fictional personas. No login/MFA (at most the site-wide demo password) | Banner |
| Write failure | "Simulate a write failure" on the publish screen reproduces a per-dependency-group rollback | Checkbox |

**Really processed:** CSV (RFC 4180 quoting and line breaks, UTF-8 check, column-count check), XLSX (real ZIP/sheet/shared-string parsing; formulas not evaluated; macros and external links refused/ignored), duplicate/expiry/provenance/dependency checks, QA/HE separation, hash re-check before publish, idempotent publish, reversal.

## Tests

```bash
node --test onboarding-studio/tests/*.test.js        # 39 domain tests (Node 20+, nothing to install)
node onboarding-studio/scripts/run-tests.mjs --e2e   # the above + browser E2E, regenerates TEST_REPORT.md
```

Results: [TEST_REPORT.md](TEST_REPORT.md).

## Deliverables

| # | File |
|---|---|
| 1 | Implementation: `public/onboarding/`; how to run: this README |
| 2 | `README.md` (this file) |
| 3 | [CHANGELOG_v0_0_to_v0_1.md](CHANGELOG_v0_0_to_v0_1.md) (includes the G0 gap assessment) |
| 4 | [PRD_TRACEABILITY.md](PRD_TRACEABILITY.md) |
| 5 | [ARCHITECTURE.md](ARCHITECTURE.md) (ERD, ADRs), [DOMAIN_CONTRACT.schema.json](DOMAIN_CONTRACT.schema.json), [samples/](samples/) |
| 6 | [SECURITY_THREAT_MODEL.md](SECURITY_THREAT_MODEL.md) (permission matrix, data flow diagram, production gap) |
| 7 | [TEST_REPORT.md](TEST_REPORT.md), `tests/`, `scripts/` |
| 8 | [DEMO_SCRIPT.md](DEMO_SCRIPT.md) |

## Known Issues

| ID | Issue | Impact | Plan |
|---|---|---|---|
| KI-01 | The v0.0 source (commit/hash) was not supplied, so the true v0.0 → v0.1 diff cannot be confirmed | G0 incomplete | Update the CHANGELOG once v0.0 source is received |
| KI-02 | XLSX imports only the first visible sheet (no sheet picker); other sheets raise a warning | Multi-table workbooks must be split | v0.2 |
| KI-03 | XLSX dates are converted from serial numbers in date columns only; cell styles are not read | Date-formatted cells in other columns stay as numbers/text | v0.2 |
| KI-04 | Browser-only storage: not shared across devices/browsers; limited by localStorage (~5 MB) | Demo use only | Server storage for production |
| KI-05 | No segregation-of-duties exception policy in v0.1 (small-company single-approver mode not designed) | A one-person company cannot split QA/HE | Product/Security to specify |
| KI-06 | Malay UI is a dictionary placeholder (falls back to English) | P1 | v0.2 |
| KI-07 | Supplier QA role is read-only scaffolding (own-evidence registration/verification is P1) | P1 | v0.2 |
| KI-08 | Audit log is an in-browser hash chain; clearing localStorage removes it | Not an official audit trail | Append-only store in production |

## Data handling

- Original files are not stored (only parsed row values).
- Personal and customer data must not be entered. A pilot with real customer data requires a separate Security / Legal gate first (SEC-06, SEC-07).
