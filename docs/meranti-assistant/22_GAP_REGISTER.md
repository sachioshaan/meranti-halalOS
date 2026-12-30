# 22 — Gap register (M1211)

This register adds to `09_GAP_REGISTER.md` (Assistant G1–G12, which still apply).

Columns:
- **Sev**: P0 blocks the CEO review; P1 is needed before any customer pilot; P2 is an improvement.
- **Status**: implementation status.
- **Evidence**: test ID or file.

| Code | Sev | Gap | Status | Reproduction / evidence | Remediation | Residual risk |
|---|---|---|---|---|---|---|
| M-01 | P1 | No OCR. Scanned PDFs and images cannot be read. | NOT IMPLEMENTED | Upload `invalid/Scanned_No_Text.pdf` → “OCR is not available” (HDI-014) | Approved on-device OCR, or a server OCR under a data-processing agreement | Customers with scanned archives must type values by hand |
| M-02 | P2 | DOCX and XLS (binary) are not parsed | NOT IMPLEMENTED | Refused with a message | Add parsers with the same bounds | — |
| M-03 | P1 | Extraction is rule-based (labels, tables). Unusual layouts give Missing or Ambiguous values. | IMPLEMENTED (rules) | 16 §Header recognition | Extend the label dictionary from real (anonymised) samples | Some values need manual entry. Nothing is invented. |
| M-04 | P0 for any real use | The mock portal is fictional. Real MYeHALAL fields, rules and terms are unknown. | SIMULATED | 18 | Legal, regulatory and security review; the portal operator's terms; official field documentation | No claim of compatibility with the real portal |
| M-05 | P1 | The extension's host permissions cover only localhost/127.0.0.1. The hosted Preview origin is not included. | IMPLEMENTED (by design) | EXT-01 | Add the exact Preview `/mock-portal/*` origin only after approval | CEO can test the extension only on a local run |
| M-06 | P1 | All authorization and rollback run in the browser (localStorage) | PARTIALLY IMPLEMENTED | 19 §5 | Server-side architecture (17 §8) | Not production-grade security. Synthetic data only. |
| M-07 | P2 | CSP keeps `'unsafe-inline'` | POTENTIAL RISK | `vercel.json` | Modularization (17 §7), then nonces | XSS impact is limited by escaping and the absence of real data |
| M-08 | P2 | 46 global function overrides make the call order hard to follow | CONFIRMED | 17 §6 | Incremental extraction (17 §7) | Regression risk on future changes, contained by 517 tests |
| M-09 | P1 | Sync with the mock portal reads only the draft saved in **this browser** (same origin) | SIMULATED | BCP-022, INT-06 | A real reconciliation needs an authorised data source | — |
| M-10 | P2 | Bahasa Melayu strings for the new screens are draft translations | VALIDATION REQUIRED | HDI-X05, BCP-X06, INT-11 (presence only) | Native review | — |
| M-11 | P1 | Production deployed SHA cannot be verified from this environment | BLOCKED (network) | Cloud proxy blocks `*.vercel.app` | CEO opens `/__build` on production | This PR does not touch production |
| M-12 | P2 | `/onboarding/` standalone prototype still deployed (unlinked) | CONFIRMED (classified as reference) | 19 §6 | CEO decides: keep or remove | None at runtime |
| M-13 | P2 | The official MERANTI/Tanggam logo is not in the repository | BLOCKED (brand asset) | Modern Light docs | Brand master file from the CEO / Brand | No substitute logo is generated |
| M-14 | P2 | Matching uses no confidence score. Possible matches are always sent to people. | IMPLEMENTED (by design) | HDI-008 | — | More manual decisions, but no invented certainty |
| M-15 | P1 | The scheme-specific content of the nine schemes is still a demo structure | VALIDATION REQUIRED | APP-003, A01b, INT-13 | Halal expert validation against MPPHM 2020 | No regulatory requirement is invented |
