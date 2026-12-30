# Production Readiness Gap Register

Severity: **Blocker** = must be closed before any real customer data; **High** = before paid pilot; **Medium** = before general availability.

| ID | Area | Gap (current demo behaviour) | Required for production | Severity |
|---|---|---|---|---|
| G01 | Identity | Demo personas, no login per user | Server authentication (OIDC), MFA for privileged roles, session management | Blocker |
| G02 | Tenancy | Memberships and org scoping enforced in browser only | Server-side authorization on every API, search, file and export; row-level isolation | Blocker |
| G03 | Persistence | `localStorage` per browser | Server database with backups, migrations, transactional publish | Blocker |
| G04 | Files | Browser-only, OCR disabled | Upload endpoint, malware scan, quarantine, isolated OCR, encrypted storage, signed URLs, retention | Blocker |
| G05 | Audit | Audit log in browser, editable | Append-only server audit log with integrity protection | Blocker |
| G06 | Secrets | One shared demo password, fallback `1124` if env unset | Per-user accounts; remove fallback; secret manager | High |
| G07 | CSP | `'unsafe-inline'` needed by inline handlers | Move scripts/handlers to files and use nonces or hashes | High |
| G08 | Integrations | All connectors simulated | Real adapters (MYeHALAL only via approved channel; Drive/SharePoint via OAuth with least scope) behind the same staging/review engine | High |
| G09 | AI | Rule-based simulation | Provider choice, DPA, permission-filtered retrieval, injection defences, evaluation, human approval gates | High |
| G10 | Certificate validity | Issuer recognition/scope not verifiable | Authoritative issuer list or verification process; scope modelling | High |
| G11 | Privacy | No PDPA assessment | Data-flow assessment, DPO decision, breach process, DPAs, cross-border analysis | High |
| G12 | Permission matrix | Conditional cells resolved strictly by engineering | Approval by Halal Operations / Product / CEO | High |
| G13 | Code structure | One 340 KB HTML with 17 wrapper chains and 6 duplicate declarations | Modular codebase, component library, typed domain layer, design tokens | Medium |
| G14 | Localization | EN/JA mixed in code; no Malay | Central translation keys, BM translation, review by native speakers | Medium |
| G15 | Accessibility | Not audited to WCAG 2.2 AA | Audit and fixes (scheduled with the UX phase) | Medium |
| G16 | Observability | None | Logs, metrics, alerting, error tracking | Medium |
| G17 | Delivery pipeline | Tests run manually | CI running unit + E2E on every PR, release gates | Medium |
| G18 | Data migration | `appsVersion: 6` blob, no versioned migration | Versioned schema migrations that never discard data on failure | Medium |
| G19 | Export | CSV export without formula-injection guard | Prefix/escape `= + - @` cells on export | Medium |
| G20 | Activation states | Only three of seven states set automatically | Full lifecycle driven by real data milestones | Medium |


---

## Ver.0.10.0 candidate (r14) update — 2026-12-07

Closed for the demo: shared-password fallback (MER-002). Still open for production: server-side authorization of every `mxCan` action, real identity and tenancy, server storage instead of localStorage, distributed rate limiting, verified Malay translation, regulator-validated scheme requirements, real OCR/extraction (currently Mode C only), notification delivery (reminders are simulated), audit log integrity (client-side, capped at 130 entries).
