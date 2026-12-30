# 09 — Gap register

| # | Gap | Status | Next step |
|---|---|---|---|
| G1 | Assistant only for manufacturer (buyer) organizations; Food Premises, suppliers, OEM/brand don't see it | NOT IMPLEMENTED | CEO decides which org types need which workflows |
| G2 | All external systems are fixtures; real fields, codes and access rules unknown | SIMULATED / VALIDATION REQUIRED | obtain official interface documentation and authorization before any design of a live link |
| G3 | Form mapping covers a representative field set, not the official MYeHALAL form | VALIDATION REQUIRED | map against the official form with JAKIM-facing staff |
| G4 | Retrieve from the fictional archive yields mostly "Unknown" fields; a local file is imported only as master-data rows (ingredient / certificate / BOM), never as a whole historical application | SIMULATED / PARTIAL | define which archive formats matter (paper, spreadsheet, PDF) and whether a file-to-application mapping is wanted |
| G5 | Renew → impact assessment: implemented for supplier, BOM and facility changes. The routing rule itself is a demo rule | IMPLEMENTED · TESTED (rule VALIDATION REQUIRED) | Halal Expert to confirm which changes need formal reassessment |
| G6 | "Next recommended actions" on the Assistant home are rule-based heuristics, no AI model | IMPLEMENTED (heuristic) | external LLM only after separate approval |
| G7 | Security checks run in the browser (single-file demo, localStorage) | PARTIALLY IMPLEMENTED | server-side enforcement in the production architecture |
| G8 | Bahasa Melayu strings are draft translations | VALIDATION REQUIRED | native review |
| G9 | Production alias not re-verified from this environment | BLOCKED (network) | CEO checks /__build on production |
| G10 | Historical records cannot be marked "verified" by anyone; there is no verification workflow for an imported external status | NOT IMPLEMENTED | decide whether a manual verification step (with evidence) is wanted |
| G11 | Organization types other than manufacturers (Food Premises, OEM, Brand Owner, Supplier, Distributor) have no Assistant access; assessed only | NOT IMPLEMENTED | needs approved requirements and permission tests per type |
| G12 | Fixture dates on Sync are fixed demo dates, not data timestamps from a real feed | SIMULATED | only meaningful once an authorized interface exists |
