# Security Architecture and Threat Model

The public demo is a **browser-only simulation**. Client-side permission checks are not security; they exist so the demo behaves like the intended product. Implemented controls and planned production controls are listed separately.

## 1. Implemented in the public demo (r11)

| Control | Where |
|---|---|
| Server-side password gate (HttpOnly, Secure, SameSite=Lax cookie; `DEMO_PASSWORD` env overrides fallback) | `middleware.js` |
| Content-Security-Policy: `default-src 'self'; script-src 'self' 'unsafe-inline'; connect-src 'self'; object-src 'none'; frame-ancestors 'none'; form-action 'self'; base-uri 'self'` | `vercel.json` |
| `X-Content-Type-Options: nosniff`, `X-Frame-Options: DENY`, `Referrer-Policy: no-referrer`, `Permissions-Policy`, `noindex` | `vercel.json` |
| No third-party scripts: OCR/PDF CDN loaders disabled; CSP blocks any external script or fetch | `r09LoadScript`, CSP (test F07) |
| Synthetic-only warning before registration, document intake and on the welcome page | `mxSyntheticWarning` (F06) |
| No password collected; verification labelled as simulated | onboarding step 1–2 |
| File intake: extension whitelist, MIME/extension match, magic bytes (PDF/PNG/JPEG), 5 MB, 10 files per session, empty files rejected | `mxCheckFile` (F03, F04) |
| Only ≤600 characters of text kept; PDF/images not parsed; nothing leaves the browser | `r09UploadFiles` (F03d, F07) |
| Output escaping of all dynamic values (`X()`), malicious filenames and script-like text rendered as text | templates (F01, F02) |
| Single authorization function with membership checks on actions and navigation | `mxCan`, `v02Act`, `v06AllowedTab` (D01–D05) |
| Demo reset removes all registered organizations/users | `resetDemo` (F05) |
| Build endpoint returns non-secret identifiers only, behind the gate | `/__build` |

Residual risks accepted for the demo: inline scripts require `'unsafe-inline'`; data in `localStorage` is readable by anyone using the same browser profile; the shared demo password is a single secret; the CSV export path (`v07CSV`) has no formula-injection guard yet (no export in the public flow).

## 2. Threat model (STRIDE, production target)

| Threat | Example | Production control |
|---|---|---|
| Spoofing | Choosing another company in the UI | Server-side authentication (OIDC), MFA for privileged roles, session binding |
| Tampering | Editing local state to approve evidence | All state transitions server-side; signed audit log; optimistic locking / versioning |
| Repudiation | "I did not approve that" | Immutable audit events with user, org, time, before/after |
| Information disclosure | Buyer A reading Buyer B's BOM; supplier seeing buyer SKUs | Org-scoped queries (row-level security), authorization on API, search, file download and export |
| Denial of service | Huge or malformed uploads | Size/type limits at the edge, quotas, isolated parser workers with time/memory limits |
| Elevation of privilege | Supplier calling an HE endpoint | Action-level authorization per membership role; no client trust |
| Malicious documents | Polyglot PDF, zip bombs, script in text | Server validation, malware scanning, quarantine bucket, sandboxed OCR, output encoding |
| Supply chain | Compromised CDN library | Vendored, pinned dependencies with SRI or bundled assets, dependency and secret scanning in CI |

## 3. File handling in production

Dedicated upload endpoint → server-side type/size validation → malware scan → quarantine storage → isolated parser/OCR workers with resource quotas → encrypted object storage → short-lived authorized download URLs → retention and deletion policy per organization.

## 4. AI security (future live AI)

* Document text is untrusted data, never instructions; strict prompt templates, no tool execution from document content (prompt injection).
* Retrieval filtered by the caller's organization and permissions before the model sees anything (cross-tenant leakage).
* Data-processing agreements and region choice for any external model provider; no customer data used for training.
* Output filtering for other organizations' identifiers; citations to verified records only.
* AI can recommend but never publish, grant access, approve evidence or make certification decisions; every such action needs a human with the right role.

The current Agent Projects feature is deterministic and rule-based, labelled "Simulated", and reads only the acting organization's verified demo rows.

## 5. Malaysia PDPA — data-flow assessment outline (legal review required)

| Topic | Notes for the assessment |
|---|---|
| Data categories | Contact data of customer staff (name, email, role), personnel/training records, possibly IDs on appointment letters; business confidential data (BOM, suppliers) |
| Role | MERANTI likely a data processor for customer content and a data user/controller for account data; to be confirmed |
| Purpose limitation | Compliance operations and evidence exchange only |
| Disclosure | Only via explicit grants between organizations; audit every delivery |
| Cross-border transfer | Hosting region and AI provider locations must be assessed under the PDPA transfer provisions as amended in 2024 |
| Retention / deletion / correction | Per-organization retention settings; deletion and correction requests |
| Breach notification | The 2024 amendments introduce data breach notification duties; incident process needed before customer data |
| Data protection officer | Appointment requirement under the amendments to be assessed |
| Vendors | DPAs with hosting, email, OCR and AI vendors |

No legal compliance is claimed; this outline is input for a separate legal review.

## 6. Production security architecture (to build)

TLS everywhere and encryption at rest with managed keys; secrets in a vault (no secrets in the client or repository); CI/CD with protected branches, code and dependency scanning, signed builds; separated dev/preview/production environments and data; access logging, monitoring and alerting; incident response runbook; backups with tested restore and defined RPO/RTO; external penetration test; security acceptance as a release gate.


---

## Ver.0.10.0 candidate (r14) update — 2026-12-07

Gate redesigned (MER-002): fail closed, HMAC-signed 12-hour sessions bound to the password fingerprint, 5 failures / 5 min / IP rate limit, body limits, no open redirect, legacy cookie rejected. Details and test list: [SECURITY_CORRECTION_REPORT](v0.10.0/SECURITY_CORRECTION_REPORT.md). New client-side surfaces: XLSX parsing (formulas never evaluated, macros refused, size/zip-bomb limits, same-origin script under the existing CSP) and SHA-256 duplicate detection in the browser (no upload).
