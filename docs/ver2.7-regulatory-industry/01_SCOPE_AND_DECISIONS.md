# 01 Scope and decisions

Scope: B001 to B061 in ten packages, on top of the frozen Ver 2.6. Development was authorized on 28 December 2026. Merge, Production, real data, outside connections and security settings were not.

| No. | Decision | Status |
|---|---|---|
| D1 | Pull request 21 is stacked on pull request 20 and must follow it | APPROVED |
| D2 | One record engine for all schemes. Products, ingredients, BOM, facilities, training, applications and CAPA stay where they are and are referenced by ID | APPROVED (instruction 7.1) |
| D3 | Six new fictional manufacturers and service companies, a second brand and a second supplier. They appear in a second identity list; the first list keeps its 15 people | PROPOSED |
| D4 | Two new roles: Logistics Coordinator and Slaughterhouse Supervisor. They prepare, and never accept | PROPOSED |
| D5 | The person who last edited or submitted a record cannot accept it | PROPOSED |
| D6 | Areas that are not linked to an application are shown and do not stop it. Linked records must be current | VALIDATION REQUIRED |
| D7 | Requirements give warnings, never an eligibility decision. An expert has not confirmed which are mandatory | VALIDATION REQUIRED |
| D8 | A brand sees only an approved, dated view for one product. It never holds quantities or supplier names | PROPOSED |
| D9 | A central kitchen without a recorded certificate is a warning | VALIDATION REQUIRED |
| D10 | Sample records are loaded only when a person asks. They are marked "Sample data" and "No person reviewed it" | PROPOSED |
| D11 | Merge and Production release of Ver 2.7 | UNDER REVIEW (CEO) |

Deferred: a specialized Assistant for the six other industries, configurable steps between factory and brand (B055), tasks created from the responsibility split (B054). Out of scope: live sign-in, database, real files, live integrations, OCR, AI models, ERP, WMS and QMS functions.
