# Demo scripts — Ver.0.10.0 candidate (synthetic data only)

Each script lists clicks a presenter makes. All data is fictional; nothing is sent anywhere. The same steps run automatically in `tests/v010.e2e.mjs` (IDs in brackets).

## 1. New SME — first application (SCN-A, ONB-06)
1. Welcome page → **Create a new demo account** (or **Start guided onboarding**).
2. Stage 1: name + email → Continue; enter **246810** → Continue; company, first facility, scheme **SC02 Food Premises** (read the applicability note, VALIDATION REQUIRED) → Continue; purpose **New application** → Continue.
3. Stage 2: **Start with sample data** → Continue → review sections A–E (nothing is approved automatically) → Continue.
4. Stage 3: activate. Dashboard: *Getting started* shows Workspace = Setup Ready, Business = First Action Available.
5. Click **Confirm scheme and product scope**. Business becomes **First Value Achieved**; preparation tasks appear under *My work*. Point out: no submission happened.

## 2. Existing certificate holder — expired certificate (ONB-06, SCN-B)
1. Register with purpose **Existing certificate** → skip import → activate.
2. *Today's priority*: the expired fictional certificate. **Start task**.
3. **1. Review certificate evidence** → **2. Request renewal from supplier**. First Value recorded; the document says "renewal requested", evidence is still not verified.
4. Documents & certificates: three separate chips (date, evidence, issuer/scope). Open the row → record a review; show that an expired date caps the result at *Insufficient Evidence*.

## 3. Connect supplier — first response (ONB-06, INV-01)
1. Register with purpose **Connect supplier** → activate (role Supplier QA).
2. First action: create product profile → stage certificate → **review the evidence** → prepare response draft, or **invite a buyer** (Organization → Company, facilities & relationships).
3. Switch (Demo controls) to the buyer HE → accept the invitation. Point out: accepting creates a relationship, **not** a document permission.

## 4. Connect — controlled evidence exchange (SCN-C, SCN-D, SCN-E)
Persona switching is in **Demo controls** (top of each page).
1. Buyer HE (Nusantara Foods): MERANTI Connect → Evidence requests → product *Vanilla Flavouring*, route via distributor → Create.
2. Supplier QA (Evergreen): request workspace shows *Current action*, checklist and blockers → Respond, Extract, Approve → Sharing permissions: recipient, item, version, expiry (table under *Related records*).
3. Distributor: deliver. Try before the grant to show the refusal and the audit entry.
4. Buyer HE: validate mapping, acknowledge receipt. QA: root cause, plan, effectiveness → verify. HE: internal closure. The timeline shows every step done and *Completed*; *Activity timeline* lists the audit events.

## 5. AI Projects and Ask MERANTI (AI-01…05)
1. Data & Intelligence → AI Assistant: read *It can / It cannot*; click a suggested question; switch project and show that conversations stay separate.
2. On the dashboard, certificates, request, CAPA, applications and data onboarding pages open **Ask MERANTI (SIMULATED)** and click a quick question: answer, why, supporting record, suggested next action, escalation. Answers use only the acting company's records and never approve anything.

## 6. Three languages (SCN-F)
EN / BM / 日本語 switch in the header. Bahasa Melayu is a **machine-drafted, unverified** translation; untranslated text falls back to English (coverage report in `tests/results/v010-i18n-ms-missing.json`).
