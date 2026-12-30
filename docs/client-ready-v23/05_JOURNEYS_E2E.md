# 05 Journeys

`tests/journeys.e2e.mjs`. Every step clicks, types or selects in the visible interface. Reading the stored records is the only thing done behind it. Each journey is one unbroken browser session that starts from the normal demo start. Results by browser: `tests/results/journeys-*.json` in the CI artifacts and `logs/`.

| Journey | What happens | What is refused | End state checked |
|---|---|---|---|
| J1 Renewal | Aina retrieves a past application, records the expiry, starts Renew from the dashboard priority, reviews differences, creates a linked draft, links evidence, requests it from the supplier. Hazim responds and grants, Adil delivers. Farah and Aina accept, close the impact assessment, approve. The mock form is filled and read again. Simulated handoff. | Double click makes one workflow. A change after approval removes it; the connector refuses the old package. Supplier does not see the application number. | New renewal linked to an unchanged past record; same after reload |
| J2 First application | New account and company, empty workspace, supplier, ingredient, certificate review, BOM, training, invited QA, approval workflow, review, handoff | Duplicate ingredient; another company cannot see supplier or application | No request, relationship or grant exists |
| J3 Certificate renewal | Hazim registers a product with an early expiry; Aina uses it; the alert leads to a prefilled renewal request; new version; return with reason; second delivery; acceptance | Second renewal opens the first; return without reason; returned delivery loses its grant; Procurement has no review | Version 2 in force, version 1 in history; only the affected SKU and application assessed |
| J4 Supplier change | Hazim sends a composition notice; Farah assesses; Aina decides that a CAPA is needed; QA verifies; Aina closes. Hana at Harbor Foods decides "no impact" | Notice without reason; QA closing a CAPA; closing before the CAPA decision; Procurement assessing | Each buyer decides alone; supplier does not see the assessment |
| J5 Amendment | Approved application, linked amendment, save and reload, QA rejects with reason, correction, second round, handoff | Reject without comment; submitter approving before QA | Predecessor identical to its earlier copy |
| J6 Schemes and roles | Nine schemes from start to approval; premises application; Connect only, direct and through a distributor | Approval settings, buyer applications and CAPA for other roles; request of another buyer | Closed requests without any application |
| Sync | MYeHALAL, MyHALALINGREDIENTS and e-Cert comparisons: keep, defer, reload, complete | Procurement decisions | No MERANTI record overwritten |

## Fixtures

Fictional companies Nusantara Foods (BUY-A), Harbor Foods (BUY-B), the demo supplier (SUP-A), the distributor (DIST-A) and Seri Rasa Foods, which J2 creates. Certificate numbers begin with HC-DEMO. Sample documents: `public/samples/hdi/A/`.

## Limits

- J6 proves that the software supports each scheme from draft to internal approval with the same demo product. It does not prove that the scheme fields are complete or legally correct.
- In J2 the invited QA is a demo identity, opened from the invitation. There is no real account or email.
