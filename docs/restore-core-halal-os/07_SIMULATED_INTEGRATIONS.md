# 07 — Simulated integrations

**No live connection exists.** MERANTI has no API authorization, credentials or government acceptance for any system below. Every simulated identifier starts with `DEMO-`. Real interfaces and fields are **VALIDATION REQUIRED**.

| ID | System | Demo behaviour | Label |
|---|---|---|---|
| INT-01 | MYeHALAL | Field-mapping preview from MERANTI records; missing-field check; simulated handoff → `DEMO-MYEHALAL-000N`; or manual filing record (user-reported, unverified) | SIMULATED |
| INT-02 | MyHALALINGREDIENTS | Simulated lookup on an application's ingredients; one fictional discrepancy (manufacturer / certificate); blocks readiness until a QA/HE keeps the internal record or flags it for supplier review | SIMULATED |
| INT-03 | e-Cert | Separate explicit action after filing → `DEMO-ECERT-000N`; needs a human issuer/scope check; expiry update = new version + renewal task | SIMULATED |
| INT-SSM | SSM | Not connected | NOT CONNECTED |
| INT-MHI | MHI | Not connected | NOT CONNECTED |
| INT-DRV | Google Drive / Dropbox | Simulated in Data Management (existing) | SIMULATED |
| INT-ERP | ERP / QMS | Simulated imports (existing) | SIMULATED |
| INT-MAIL | Email | Not connected (in-app notices) | NOT CONNECTED |

Guarantees tested: filing never creates an e-Cert (F-APP-06, F-INT-02); e-Cert only via its own action (F-INT-03); every exchange is written to `integrationEvents` and the audit log as `SIMULATED_*`.
