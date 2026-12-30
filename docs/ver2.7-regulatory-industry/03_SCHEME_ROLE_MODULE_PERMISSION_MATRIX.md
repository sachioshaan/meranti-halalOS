# 03 Scheme, role, module and permission matrix

Status: PROPOSED. Read from the running program, not written by hand. Browser simulation, not server security.

**V** view and export own records, **E** create and edit, **R** accept, approve or close, **No** refused, **-** the record type does not apply to the company. "Halal Executive", "QA" and "R&D" are read in a company where the type applies. All rights hold only inside the own company, and for a premises PIC only in assigned outlets.

| Record | IDs | Schemes | Halal Executive | QA | R&D | Procurement | OEM Factory QA | Brand Owner QA | Premises PIC | Restaurant HQ | Logistics Coordinator | Slaughterhouse Supervisor | Supplier QA | Distributor | Operator |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| Rule revision | B001 | all | VER | VER | V | No | VER | - | V | VER | No | No | - | - | - |
| Rule change impact | B002 | all | VER | VE | V | No | VE | - | No | VER | No | No | - | - | - |
| Monitoring plan | B003 | all | VER | VER | VE | No | VER | - | VE | VER | VE | VE | - | - | - |
| Laboratory test | B003, B004 | all | VER | VER | VE | No | VER | - | VE | VER | VE | VE | - | - | - |
| Complaint | B005 | all | VER | VE | VE | No | VER | - | VE | VER | VE | VE | - | - | - |
| Contract | B006, B050 | all | VER | VER | VE | VE | VER | - | VE | VER | VE | VE | - | - | - |
| Product label | B007 | all | VER | VER | VE | No | VER | - | VE | VER | VE | VE | - | - | - |
| Licence or permit | B008, B058 | all | VER | VER | VE | No | VER | - | VE | VER | VE | VE | - | - | - |
| Production process | B009, B036 | SC01, SC03, SC04, SC05, SC08, SC09 | VER | VER | VE | No | VER | - | - | - | - | - | - | - | - |
| Production lot | B010, B025, B048 | SC01, SC03, SC04, SC05, SC07, SC08, SC09 | VER | VER | VE | No | VER | - | - | - | - | VE | - | - | - |
| Processing aid | B011, B020, B021 | SC01, SC04, SC05, SC08 | VER | VER | VE | No | VER | - | - | - | - | - | - | - | - |
| Packaging material | B012 | SC01, SC03, SC04, SC05, SC08, SC09 | VER | VER | VE | VE | VER | - | - | - | - | - | - | - | - |
| Worker qualification | B013, B045 | SC01, SC02, SC06, SC07, SC08 | VER | VER | No | No | VER | - | VE | VER | VE | VE | - | - | - |
| Cleaning or sertu record | B014, B031, B042 | SC01, SC02, SC03, SC04, SC05, SC06, SC07, SC08, SC09 | VER | VER | No | No | VER | - | VE | VER | VE | VE | - | - | - |
| Composition | B015, B024, B033 | SC01, SC03, SC04, SC05, SC08 | VER | VER | VE | No | VER | - | - | - | - | - | - | - | - |
| Material origin | B016, B035, B060 | SC01, SC03, SC04, SC05, SC08, SC09 | VER | VER | VE | No | VER | - | - | - | - | - | - | - | - |
| Product registration reference | B017, B022, B057 | SC03, SC04, SC09 | VER | VER | VE | - | - | - | - | - | - | - | - | - | - |
| Site quality review | B018, B023, B061 | SC03, SC04, SC09 | VER | VER | VE | - | - | - | - | - | - | - | - | - | - |
| Change request | B019 | SC01, SC02, SC03, SC04, SC05, SC08, SC09 | VER | VER | VE | No | VER | - | VE | VER | - | - | - | - | - |
| Component | B034, B059 | SC05, SC09 | VER | VER | VE | - | - | - | - | - | - | - | - | - | - |
| Recipe | B027 | SC02 | VER | VER | V | No | - | - | VE | VER | - | - | - | - | - |
| Menu item | B026 | SC02 | VER | VER | V | No | - | - | VE | VER | - | - | - | - | - |
| Outlet profile | B028 | SC02 | VER | VER | V | No | - | - | VE | VER | - | - | - | - | - |
| Central kitchen supply | B029 | SC02 | VER | VER | V | No | - | - | VE | VER | - | - | - | - | - |
| Daily check | B030 | SC02 | VER | VER | V | No | - | - | VE | VER | - | - | - | - | - |
| Brand product | B051 | SC08 | VER | VER | VE | No | VER | - | - | - | - | - | - | - | - |
| BOM view for a brand | B052 | SC08 | VER | VER | VE | No | VER | - | - | - | - | - | - | - | - |
| Responsibility split | B054 | SC08 | VER | VER | VE | No | VER | - | - | - | - | - | - | - | - |
| Two-company approval | B055 | SC08 | VER | VER | VE | No | VER | - | - | - | - | - | - | - | - |
| Warehouse zone | B037 | SC06 | VER | VER | - | - | - | - | - | - | VE | - | - | - | - |
| Vehicle | B038 | SC06 | VER | VER | - | - | - | - | - | - | VE | - | - | - | - |
| Consignment | B039 | SC06 | VE | VE | - | - | - | - | - | - | VE | - | - | - | - |
| Separation check | B040 | SC06 | VER | VER | - | - | - | - | - | - | VE | - | - | - | - |
| Transport record | B041 | SC06 | VER | VER | - | - | - | - | - | - | VE | - | - | - | - |
| Veterinary document | B049 | SC07 | VER | VER | - | - | - | - | - | - | - | VE | - | - | - |
| Animal origin | B044 | SC07 | VER | VER | - | - | - | - | - | - | - | VE | - | - | - |
| Livestock lot | B043 | SC07 | VER | VER | - | - | - | - | - | - | - | VE | - | - | - |
| Daily record | B046 | SC07 | VER | VER | - | - | - | - | - | - | - | VE | - | - | - |
| Halal supervision | B047 | SC07 | VER | VER | - | - | - | - | - | - | - | VE | - | - | - |
| Medical device | B056 | SC09 | VER | VER | VE | - | - | - | - | - | - | - | - | - | - |
| Shared record | B053, B048 | all | VER | VER | No | No | VER | V | No | VER | VE | VE | - | - | - |

A person never accepts a record that the same person edited or submitted. A brand owner sees shared records, confirms agreements of its own company, asks for evidence and gives its own approval. The platform operator has no right in any company.

## Steps of each record

| Record | Step | From | To | Another person needed | Reason needed |
|---|---|---|---|---|---|
| Standard steps (most records) | submit, accept, return, confirm after a change, hold, release, retire | - | - | accept, release | return, confirm, hold, release, retire |
| Rule change impact | Look for new records | Open | Open | No | No |
| Rule change impact | Close the assessment | Open | Closed | Yes | No |
| Rule change impact | Withdraw | Open, Closed | Withdrawn | No | Yes |
| Laboratory test | Record the sample | Planned, Sampled | Sampled | No | No |
| Laboratory test | Record the result | Sampled, Result recorded | Result recorded | No | No |
| Laboratory test | Accept the result | Result recorded | Reviewed | Yes | No |
| Laboratory test | Reject the result | Result recorded | Rejected | No | Yes |
| Laboratory test | Record the report (simulated) | Reviewed | Reported | No | No |
| Complaint | Assign the investigation | Registered, Investigating | Investigating | No | No |
| Complaint | Propose the resolution | Investigating | Resolution proposed | No | No |
| Complaint | Close the complaint | Resolution proposed | Closed | Yes | No |
| Complaint | Investigate again | Resolution proposed, Closed | Investigating | No | Yes |
| Contract | Submit for review | Draft, Returned | In review | No | No |
| Contract | Accept (internal review) | In review | Accepted | Yes | No |
| Contract | Return with a reason | In review | Returned | No | Yes |
| Contract | Confirm after the change | Accepted, Confirmed | Accepted | No | Yes |
| Contract | Put on hold | Accepted, Confirmed | On hold | No | Yes |
| Contract | Release the hold | On hold | Accepted | Yes | Yes |
| Contract | Retire | Accepted, On hold, Confirmed | Retired | No | Yes |
| Contract | Confirm for our company (other company) | Accepted | Confirmed | No | No |
| Change request | Submit for review | Draft, Returned | In review | No | No |
| Change request | Accept (internal review) | In review | Accepted | Yes | No |
| Change request | Return with a reason | In review | Returned | No | Yes |
| Change request | Decline | In review | Declined | No | Yes |
| Change request | Apply the change | Accepted | Applied | No | No |
| Two-company approval | Submit for the factory review | Draft, Returned | Factory review | No | No |
| Two-company approval | Approve for the factory | Factory review | Brand review | Yes | No |
| Two-company approval | Return with a reason | Factory review | Returned | No | Yes |
| Two-company approval | Approve for the brand (other company) | Brand review | Approved by both | No | No |
| Two-company approval | Return to the factory (other company) | Brand review | Returned | No | Yes |
| Two-company approval | Start a new round after the change | Approved by both, Brand review | Draft | No | Yes |
| Consignment | Record loading | Booked | Loaded | No | No |
| Consignment | Record departure | Loaded | In transit | No | No |
| Consignment | Record delivery | In transit, Loaded | Delivered | No | No |
| Consignment | Put on hold | Booked, Loaded, In transit | On hold | No | Yes |
| Consignment | Release the hold | On hold | Booked | No | Yes |
| Shared record | Give permission | Draft, Requested | Approved | Yes | No |
| Shared record | Refuse | Draft, Requested | Refused | No | Yes |
| Shared record | Deliver this version | Approved | Shared | No | No |
| Shared record | Accept after review (other company) | Shared | Received | No | No |
| Shared record | Return with a reason (other company) | Shared | Refused | No | Yes |
| Shared record | Revoke | Approved, Shared, Received | Revoked | No | Yes |

## Schemes, organization types and modules

Common to all nine: Rule revision, Rule change impact, Monitoring plan, Laboratory test, Complaint, Contract, Product label, Licence or permit, Shared record; also applications, evidence, BOM, training, CAPA, tasks and audit log.

| Scheme | Demo company | Organization type | People | Industry records | Path run to the simulated handoff |
|---|---|---|---|---|---|
| SC01 | BUY-A Nusantara Foods | Manufacturer | Aina HE, Farah QA, Irfan R&D, Nora Procurement | Production process, Production lot, Processing aid, Packaging material, Worker qualification, Cleaning or sertu record, Composition, Material origin, Change request | Linking and checks (FOOD); handoff in J2 |
| SC02 | PREM-A Kampung Kitchen | Food premises | Rahim HQ, Siti PIC | Worker qualification, Cleaning or sertu record, Change request, Recipe, Menu item, Outlet profile, Central kitchen supply, Daily check | PREMASSIST |
| SC03 | COS-A Kencana Rupa | Manufacturer | Hayati HE, Imran QA, Suri R&D | Production process, Production lot, Packaging material, Cleaning or sertu record, Composition, Material origin, Product registration reference, Site quality review, Change request | COSMETICS |
| SC04 | PHA-A Sinar Bakti Pharma | Manufacturer | Kamal HE, Laila QA, Nizam R&D | Production process, Production lot, Processing aid, Packaging material, Cleaning or sertu record, Composition, Material origin, Product registration reference, Site quality review, Change request | PHARMA (approval) |
| SC05 | CGD-A Rumah Damai Goods | Manufacturer | Mira HE, Osman QA, Putri R&D | Production process, Production lot, Processing aid, Packaging material, Cleaning or sertu record, Composition, Material origin, Change request, Component | GOODS |
| SC06 | LOG-A Lintas Amanah Logistics | Logistics provider | Qadir HE, Rina QA, Samad Coordinator | Worker qualification, Cleaning or sertu record, Warehouse zone, Vehicle, Consignment, Separation check, Transport record | LOGISTICS |
| SC07 | SLH-A Padang Sentosa Abattoir | Slaughterhouse | Tariq HE, Ummi QA, Wafi Supervisor | Production lot, Worker qualification, Cleaning or sertu record, Veterinary document, Animal origin, Livestock lot, Daily record, Halal supervision | SLAUGHTER |
| SC08 | OEM-A Fictional OEM Factory; BRAND-A, BRAND-B | OEM, brand owner | Fauzi HE, Maya QA; Bela and Gita for the brands | Production process, Production lot, Processing aid, Packaging material, Worker qualification, Cleaning or sertu record, Composition, Material origin, Change request, Brand product, BOM view for a brand, Responsibility split, Two-company approval | OEM |
| SC09 | MED-A Cahaya Nadi Devices | Manufacturer | Yasmin HE, Zaid QA, Dewi R&D | Production process, Production lot, Packaging material, Cleaning or sertu record, Material origin, Product registration reference, Site quality review, Change request, Component, Medical device | DEVICES |

## What was tested

- E2E10 2238 refused direct calls over all 41 record types: other company, supplier, distributor, operator, inactive member, unknown action, forged facility, stale state. Nothing changed.
- New roles: the Logistics Coordinator and the Slaughterhouse Supervisor can prepare and cannot accept.
- Company, brand, outlet and facility limits: FOOD, PREMISES, OEM, LOGISTICS, SLAUGHTER, DENY.
- The matrix of the 19 earlier actions (Ver 2.6, 1995 decisions) passed again, unchanged.
- Not tested: every combination of every screen, record state and person. There is no server that enforces these rights.

## The 40 capabilities of the Product Bible

The table in `docs/ver2.6-existing-completion/03_SCHEME_ROLE_MODULE_PERMISSION_MATRIX.md` stays valid. Changes in Ver 2.7:

| IDs | Change |
|---|---|
| OS04 | Dedicated records for all nine schemes |
| OS05, OS07 | Linked records, checked before the review |
| OS08, OS10 | Formula, recipe, composition and component versions; an accepted formula updates the BOM with history |
| OS13, OS14 | CAPA and training linked from the new records |
| OS18 | Trace in both directions over lots, materials, animals and consignments |
| OS21 | Tasks from the live state of the records |
| OS24 | Versioned requirement library |
| CN11 | Factory and brand: agreement, view, grant, two approvals |
| MA01 to MA04 | Open to food premises |
