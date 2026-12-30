# 19 — Security, permissions and data integrity (incl. Appendix A CTO audit)

Classification:
- Findings: CONFIRMED / POTENTIAL RISK / TESTED / VALIDATION REQUIRED.
- Implementation: IMPLEMENTED / TESTED / SIMULATED / PARTIALLY IMPLEMENTED / NOT IMPLEMENTED / BLOCKED.

**Scope note:** every check runs in the browser of a single-file demo with localStorage. Browser checks are not production-grade security and are not claimed to be. See 17 §8.

## 1. Appendix A P0 — authorization and data integrity
| # | Item | Finding | Status | Evidence |
|---|---|---|---|---|
| A-1 | `mxCan` denies unknown, missing or prototype actions by default | The effective `mxCan` is the M309 override. It already returns “Unknown action … (deny by default)”. An earlier reading of the base function suggested a defect; that defect does not exist in the effective code. | TESTED (already implemented in M309) | SEC-01 |
| A-1 | Inactive membership grants nothing | Suspended membership → “not a member” | TESTED | SEC-02 |
| A-1 | Forged / foreign organization id | A forged id or a supplier org cannot publish a staged row | TESTED | SEC-03 |
| A-2 | `v07Publish`, `mxStudioPublishAll` by direct invocation | `mxStudioPublishAll` had no own guard. **Added** `mxCan('record.publish')`. QA invocation now changes nothing. | IMPLEMENTED · TESTED | SEC-04 |
| A-2 | Grant / Deliver / QA / Close / CAPA by the wrong role or organization | Direct calls change nothing | TESTED | SEC-05 |
| A-3 | One source of truth | Applications only in `D.v02.applications`. HDI and the connector write no second application store. | TESTED | INT-09 |
| A-4 | Repeated imports | Same documents again → refused, `HDI_DUPLICATE_REFUSED`, nothing written | TESTED | HDI-013 |
| A-5 | `mxStudioTask` with zero certificates | M309-05 override already refuses. No `FIRST_TASK_COMPLETED`, no expiry verification. | TESTED (already implemented in M309) | SEC-06 |
| A-6 | Stale approvals and partial failures | Stale HDI review → refused. Stale connector package → refused. Import failure after stage/publish → full rollback (`HDI_IMPORT_ROLLED_BACK`). | IMPLEMENTED · TESTED | HDI-010, HDI-X01, BCP-X04 |

## 2. New permission matrix entries
| Action | Allowed roles | Notes |
|---|---|---|
| `history.import` | Halal Executive, Quality Assurance, R&D | The final import is Halal Executive only (`asPublisher`). Buyer organizations only. |
| `connector.transfer` | Halal Executive | Approve and fill. QA and R&D may preview. Procurement cannot start a connector session (INT-08). |

Both are in the buyer-only list of the base `mxCan`. Cross-organization attempts are audited: `CONNECTOR_CROSS_ORG_DENIED` (BCP-003) and `HDI_ORG_MISMATCH` (HDI-016).

## 3. Extension security (Appendix B)
| Requirement | Status | Evidence |
|---|---|---|
| Host permissions: only `localhost`/`127.0.0.1` `/mock-portal/*` | TESTED | EXT-01 |
| No all-sites access, no government domain | TESTED | EXT-01 |
| No `cookies`/`storage`/`tabs`/`scripting`/`webRequest` permission; no remote code | TESTED | EXT-01, EXT-02 |
| No access to MERANTI internal localStorage. The content script does not run on the MERANTI app on the same host. | TESTED | EXT-02, EXT-04 |
| Sender/origin validation (side panel only; content script accepts only the service worker) | TESTED | EXT-07 |
| Form version, field allowlist, package version, `simulated` flag | TESTED | EXT-05, BCP-005 |
| Explicit confirmation; only approved fields; overwrite only with approval | TESTED | EXT-06, BCP-008/009 |
| No network requests to other hosts | TESTED | EXT-08, M1211-00 |

## 4. Upload and parsing
- Magic-byte sniffing.
- Size, count, inflate, entry, row, cell, time and depth bounds (16).
- Macros, encrypted files, JavaScript/Launch/EmbeddedFile in PDF are refused.
- Formulas are never evaluated.
- All displayed text is escaped. Markup stays inert (HDI-P03, HDI-014).
- File **content is never stored**. Only name, size, SHA-256 and method are kept (HDI-001).

## 5. CSP and storage review (Appendix A-9)
- **CSP** (`vercel.json`, applied to all paths and by `tests/serve.mjs`):
  `default-src 'self'; script-src 'self' 'unsafe-inline'; … connect-src 'self'; object-src 'none'; frame-ancestors 'none'`.
  - New code adds only same-origin script files. No CDN or external fetch exists.
  - **POTENTIAL RISK:** `'unsafe-inline'` remains, because the single-file app uses inline scripts and `onclick` handlers. Removing it needs the modularization in 17 §7.
- **Storage:** app state in `localStorage['ai-halal-v06-data']`, UI preference in `meranti-ui-sidebar`, and the mock draft in `mock-mye-draft`.
  - No credentials, no session tokens, no file content.
  - **CONFIRMED** limitation: anyone with access to the browser profile can read or modify the demo state. This is acceptable only because all data is synthetic.
- **Open demo:** there is no password, by CEO decision of 2026-12-07. **CONFIRMED** intentional. The demo is synthetic-only, and every screen shows the synthetic/simulated banner.

## 6. `/onboarding/` classification (Appendix A-8)
`public/onboarding/` is Onboarding Studio v0.1, an ES-module prototype with its own strict CSP and its own tests (`npm run test:onboarding`, report e2e 17).
- It is **not linked** from the app since r15. The Studio flow now runs inside the main demo.
- **Classification: reference prototype / test fixture**, not an active product workflow. It does not compete at runtime: the app never loads it.
- **CEO decision pending:** keep it as a reference, or remove it. The suites stay green either way.

## 7. Government-system boundaries (verified by design and tests)
None of the following is implemented:
- access to MYeHALAL, JAKIM, MyHALALINGREDIENTS or e-Cert
- CAPTCHA or login circumvention
- session cookie handling
- private APIs
- official submission

The mock form's Submit button is disabled. There is no claim of partnership or endorsement. Every external system in the demo is labelled SIMULATED.
