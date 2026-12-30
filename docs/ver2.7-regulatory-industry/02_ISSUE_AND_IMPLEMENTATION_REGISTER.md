# 02 Issue and implementation register, B001 to B061

Before Ver 2.7 none of these had its own function. Code: `public/regulatory/`. "Record" names the record type and its ID prefix. Test names are quoted from `tests/v27.e2e.mjs`; the full list is below.

| Disposition | Items |
|---|---|
| IMPLEMENTED & TESTED | 59 |
| PARTIAL | 2 (B054, B055) |
| BLOCKED | 0 |

"Tested" means tested by software with fictional data. No expert, customer or native Malay speaker has used it.

| ID | Package | Capability | Record | Test group | Positive | Negative | Disposition | Limit or remaining |
|---|---|---|---|---|---|---|---|---|
| B001 | B1 | Regulatory intelligence | Rule revision `REV` | RULES | 9 | 3 | IMPLEMENTED & TESTED | 21 requirements entered; clause reading needs an expert |
| B002 | B1 | Regulatory change impact | Rule change impact `IMP` | RULES | 4 | 1 | IMPLEMENTED & TESTED | Assignment and finish are kept inside the assessment |
| B003 | B1 | Self-monitoring | Monitoring plan `MON`, Laboratory test `SMP` | MONITOR | 4 | 2 | IMPLEMENTED & TESTED | Table A to D reading needs an expert |
| B004 | B1 | Laboratory tests | Laboratory test `SMP` | MONITOR | 6 | 4 | IMPLEMENTED & TESTED | No laboratory is connected |
| B005 | B1 | Complaints | Complaint `CMP` | CONTROL | 3 | 4 | IMPLEMENTED & TESTED | - |
| B006 | B1 | Third-party contracts | Contract `CON` | CONTROL | 2 | 1 | IMPLEMENTED & TESTED | Not a signature |
| B007 | B1 | Product labels | Product label `LBL` | CONTROL | 2 | 1 | IMPLEMENTED & TESTED | Not a legal label check |
| B008 | B1 | Licences and permits | Licence or permit `PMT` | CONTROL | 5 | 1 | IMPLEMENTED & TESTED | No official check |
| B009 | B2 | Production process | Production process `PRC` | FOOD | 1 | 1 | IMPLEMENTED & TESTED | - |
| B010 | B2 | Batch and lot | Production lot `LOT` | FOOD | 2 | 2 | IMPLEMENTED & TESTED | - |
| B011 | B2 | Processing aids | Processing aid `MAT` | FOOD | 1 | 2 | IMPLEMENTED & TESTED | - |
| B012 | B2 | Packaging material | Packaging material `PKG` | FOOD | 2 | 1 | IMPLEMENTED & TESTED | - |
| B013 | B2 | Food handlers | Worker qualification `WRK` | FOOD | 1 | 1 | IMPLEMENTED & TESTED | Fictional worker IDs only |
| B014 | B2 | Cleaning and sertu | Cleaning or sertu record `CLN` | FOOD | 2 | 1 | IMPLEMENTED & TESTED | Validity of a sertu is never confirmed |
| B026 | B3 | Menu | Menu item `MNU` | PREMISES | 2 | 1 | IMPLEMENTED & TESTED | - |
| B027 | B3 | Recipe | Recipe `RCP` | PREMISES | 1 | 1 | IMPLEMENTED & TESTED | - |
| B028 | B3 | Outlets | Outlet profile `OUT` | PREMISES | 2 | 2 | IMPLEMENTED & TESTED | - |
| B029 | B3 | Central kitchen | Central kitchen supply `KTC` | PREMISES | 2 | 2 | IMPLEMENTED & TESTED | Warning only, not a gate |
| B030 | B3 | Daily checklist | Daily check `DLY` | PREMISES | 3 | 2 | IMPLEMENTED & TESTED | - |
| B031 | B3 | Kitchen hygiene | Cleaning or sertu record `CLN` | PREMISES | 1 | 1 | IMPLEMENTED & TESTED | - |
| B032 | B3 | Food premises Assistant | MERANTI Assistant | PREMASSIST | 9 | 2 | IMPLEMENTED & TESTED | Rules, not live AI |
| B050 | B4 | Manufacturing agreement | Contract `CON` | OEM | 2 | 2 | IMPLEMENTED & TESTED | - |
| B051 | B4 | Multi-brand products | Brand product `BRP` | OEM | 1 | 1 | IMPLEMENTED & TESTED | - |
| B052 | B4 | Brand BOM view | BOM view for a brand `BVW` | OEM | 2 | 1 | IMPLEMENTED & TESTED | - |
| B053 | B4 | Brand evidence sharing | Shared record `SHR` | OEM | 7 | 2 | IMPLEMENTED & TESTED | - |
| B054 | B4 | Manufacturing responsibility | Responsibility split `RSP` | OEM | 2 | 1 | PARTIAL | The split is recorded, reviewed and compared with Table B of Circular 1/2025. It creates no tasks for each party by itself |
| B055 | B4 | Factory and brand approval | Two-company approval `BAP` | OEM | 3 | 2 | PARTIAL | Each company approves for itself. The two steps are fixed; a company cannot configure them |
| B015 | B5 | Formula | Composition `FML` | COSMETICS | 2 | 2 | IMPLEMENTED & TESTED | - |
| B016 | B5 | Ingredient origin | Material origin `ORG` | COSMETICS | 2 | 2 | IMPLEMENTED & TESTED | - |
| B017 | B5 | Product notification | Product registration reference `RGR` | COSMETICS | 2 | 1 | IMPLEMENTED & TESTED | No connection to the regulator |
| B018 | B5 | Cosmetic GMP | Site quality review `QLT` | COSMETICS | 1 | 1 | IMPLEMENTED & TESTED | Not a GMP certificate |
| B019 | B5 | Formula change control | Change request `CHG` | COSMETICS | 2 | 2 | IMPLEMENTED & TESTED | - |
| B020 | B6 | Active pharmaceutical ingredient | Processing aid `MAT` | PHARMA | 1 | 1 | IMPLEMENTED & TESTED | - |
| B021 | B6 | Excipient | Processing aid `MAT` | PHARMA | 1 | 1 | IMPLEMENTED & TESTED | - |
| B022 | B6 | Pharmaceutical registration | Product registration reference `RGR` | PHARMA | 1 | 1 | IMPLEMENTED & TESTED | No connection to the regulator |
| B023 | B6 | Pharmaceutical GMP | Site quality review `QLT` | PHARMA | 1 | 1 | IMPLEMENTED & TESTED | Not a GMP certificate |
| B024 | B6 | Formulation | Composition `FML` | PHARMA | 2 | 1 | IMPLEMENTED & TESTED | No dosage or potency |
| B025 | B6 | Batch traceability | Production lot `LOT` | PHARMA | 2 | 2 | IMPLEMENTED & TESTED | Not a product release |
| B033 | B7 | Material composition | Composition `FML` | GOODS | 1 | 1 | IMPLEMENTED & TESTED | - |
| B034 | B7 | Components | Component `CPN` | GOODS | 1 | 2 | IMPLEMENTED & TESTED | - |
| B035 | B7 | Material origin | Material origin `ORG` | GOODS | 1 | 1 | IMPLEMENTED & TESTED | - |
| B036 | B7 | Manufacturing process | Production process `PRC` | GOODS | 1 | 1 | IMPLEMENTED & TESTED | - |
| B037 | B8 | Warehouse zones | Warehouse zone `ZON` | LOGISTICS | 1 | 1 | IMPLEMENTED & TESTED | - |
| B038 | B8 | Fleet | Vehicle `VEH` | LOGISTICS | 1 | 1 | IMPLEMENTED & TESTED | No live tracking |
| B039 | B8 | Cargo | Consignment `CGO` | LOGISTICS | 1 | 2 | IMPLEMENTED & TESTED | - |
| B040 | B8 | Segregation | Separation check `SEG` | LOGISTICS | 3 | 1 | IMPLEMENTED & TESTED | - |
| B041 | B8 | Transport records | Transport record `TRP` | LOGISTICS | 1 | 2 | IMPLEMENTED & TESTED | - |
| B042 | B8 | Warehouse cleaning and sertu | Cleaning or sertu record `CLN` | LOGISTICS | 1 | 1 | IMPLEMENTED & TESTED | Validity of a sertu is never confirmed |
| B043 | B9 | Livestock | Livestock lot `LIV` | SLAUGHTER | 1 | 1 | IMPLEMENTED & TESTED | - |
| B044 | B9 | Animal origin | Animal origin `ANO` | SLAUGHTER | 1 | 1 | IMPLEMENTED & TESTED | - |
| B045 | B9 | Slaughterman qualification | Worker qualification `WRK` | SLAUGHTER | 1 | 1 | IMPLEMENTED & TESTED | Issuer is not checked |
| B046 | B9 | Daily slaughterhouse record | Daily record `SLD` | SLAUGHTER | 1 | 4 | IMPLEMENTED & TESTED | - |
| B047 | B9 | Halal supervision | Halal supervision `SUP` | SLAUGHTER | 2 | 1 | IMPLEMENTED & TESTED | No religious or welfare verdict |
| B048 | B9 | Slaughterhouse traceability | Production lot `LOT`, Shared record `SHR` | SLAUGHTER | 2 | 2 | IMPLEMENTED & TESTED | - |
| B049 | B9 | Veterinary documents | Veterinary document `VET` | SLAUGHTER | 1 | 1 | IMPLEMENTED & TESTED | No veterinary judgement |
| B056 | B10 | Device master | Medical device `DEV` | DEVICES | 2 | 1 | IMPLEMENTED & TESTED | No clinical claim |
| B057 | B10 | Device registration | Product registration reference `RGR` | DEVICES | 3 | 1 | IMPLEMENTED & TESTED | Exemption needs an expert |
| B058 | B10 | Establishment licence | Licence or permit `PMT` | DEVICES | 1 | 1 | IMPLEMENTED & TESTED | - |
| B059 | B10 | Component traceability | Component `CPN` | DEVICES | 2 | 1 | IMPLEMENTED & TESTED | - |
| B060 | B10 | Biological material origin | Material origin `ORG` | DEVICES | 1 | 1 | IMPLEMENTED & TESTED | No biological handling advice |
| B061 | B10 | Device quality | Site quality review `QLT` | DEVICES | 2 | 1 | IMPLEMENTED & TESTED | Not an ISO or QMS claim |

## Faults found and fixed during the work

| Found by | Fault | Fix |
|---|---|---|
| LOGISTICS, PREMASSIST | Handoff blocked for services and premises (older fault, see 00) | Field filled from the menu or marked as a service |
| COSMETICS, DEVICES | Withdrawn approval could not be renewed (older fault, see 00) | Old snapshot no longer blocks the new review |
| OEM | The brand could not open the approval that waited for it | Shown under "Shared with us" |
| DEVICES | A changed sample record gave no reminder | Reminder also for sample records after the first change |
| MONITOR | The result form asked for tests the plan did not need | Only the porcine result is always required |
| v26 APPROVE | Choosing the premises company added materials to the data | Added only when a screen that uses them opens |

## Tests for each ID

### B1 Common

**B001 Regulatory intelligence**

- + B001 the library lists requirements with version, source and clause
- + B001 E2E01 the version in force follows the effective date (31 March and 1 April 2026)
- + B001 a requirement shows its source link, clause, state and VALIDATION REQUIRED
- + B001 a revision is saved as a draft
- + B001 E2E01 an unreviewed revision changes nothing
- + B001 E2E01 after another person accepts it, the new version is in force for this company
- + B001 the revision survives a reload
- + B001 E2E01 another company keeps the built-in version
- + B001 E2E01 rollback: retiring the revision brings the earlier version back and keeps the record
- Refused: B001 negative: a link without https is refused and the entries stay on the screen
- Refused: B001 negative: the person who submitted cannot accept (direct call)
- Refused: B001 negative: Procurement cannot record a revision (direct call)

**B002 Regulatory change impact**

- + B002 an impact assessment lists the facilities, applications and records of the company
- + B002 an affected record needs a finished task
- + B002 E2E01 a second person closes the assessment
- + B002 the built-in versions are untouched and old versions stay visible
- Refused: B002 negative: it cannot be closed while a line is undecided

**B003 Self-monitoring**

- + B003 E2E02 a monitoring plan shows that the tests apply, which ones and who samples
- + B003 the next sample date appears as a task
- + B003 E2E02 a product outside the rule needs no sampling fields and is not forced
- + B003 E2E02 after the first complete test the plan asks for porcine DNA only
- Refused: B003 negative: no test can be planned for a product outside the rule
- Refused: B003 B004 negative: Procurement cannot plan or record tests (direct call)

**B004 Laboratory tests**

- + B004 E2E02 an unclear result keeps the test unresolved
- + B004 E2E02 another person accepts a complete result
- + B004 the report is due on the 15th of the next month, also over the year end
- + B004 E2E02 the report is recorded as simulated
- + B004 a CAPA opens from the result
- + B004 the rejected test stays in the history
- Refused: B004 negative: a sampling date in the future is refused
- Refused: B004 negative: the person who entered the result cannot accept it (direct call)
- Refused: B004 negative: a detected result cannot be accepted
- Refused: B003 B004 negative: Procurement cannot plan or record tests (direct call)

**B005 Complaints**

- + B005 an urgent complaint is a high task
- + B005 E2E03 a retry returns the same CAPA
- + B005 E2E03 after the CAPA is verified and closed, the Halal Executive closes the complaint
- Refused: B005 negative: the same complaint cannot be registered twice
- Refused: B005 E2E03 negative: it cannot be closed before the CAPA exists
- Refused: B005 E2E03 negative: it cannot be closed while the CAPA is open
- Refused: B005 E2E03 negative: R&D cannot close or reopen a complaint (direct call)

**B006 Third-party contracts**

- + B006 E2E04 a contract is reviewed, shows that it is not a signature and becomes a reminder
- + B006 the required content of a storage contract is marked for expert validation
- Refused: B006 negative: an end date before the start is refused

**B007 Product labels**

- + B007 E2E04 changing an accepted label starts version 2 and removes the acceptance
- + B007 the two versions can be compared
- Refused: B007 negative: an item that nobody checked blocks the review

**B008 Licences and permits**

- + B008 E2E04 a licence is recorded, reviewed and says that no official check was made
- + B008 records that are not linked do not block an application
- + B008 E2E04 an expired linked licence blocks readiness and tells the person
- + B008 the application shows the problem
- + B008 E2E09 an area can be marked as not applicable with a reason
- Refused: B008 negative: a permit of another scheme is refused

### B2 SC01 Food and beverage

**B009 Production process**

- + B009 E2E05 a versioned process is reviewed by another person
- Refused: B009 negative: a step without a halal control blocks the review

**B010 Batch and lot**

- + B010 E2E05 the lot traces back to the process, the aid, the packaging and the material
- + B010 E2E05 a lot can be held; release needs a closed CAPA
- Refused: B010 negative: a lot without the BOM material, or with another one, is incomplete
- Refused: B010 negative: a lot number is unique

**B011 Processing aids**

- + B011 E2E05 a processing aid uses the existing material, not a copy
- Refused: B011 negative: the same material and use cannot be listed twice
- Refused: B011 negative: a pharmaceutical use is refused for a food company

**B012 Packaging material**

- + B012 Procurement can prepare packaging; an unknown origin blocks the review
- + B012 E2E05 packaging is accepted by QA
- Refused: B012 negative: Procurement cannot accept it (direct call)

**B013 Food handlers**

- + B013 E2E05 a food handler is linked to the existing training record
- Refused: B013 negative: a personal name is refused as worker ID

**B014 Cleaning and sertu**

- + B014 sertu is separate from ordinary cleaning and needs the competent person; validity is never confirmed
- + B014 E2E05 an ordinary cleaning record is accepted
- Refused: B014 negative: a future cleaning date is refused (direct call)

### B3 SC02 Food premises

**B026 Menu**

- + B026 a displayed item outside the declared menu is flagged, with the rule
- + B026 E2E06 the menu item is accepted
- Refused: B026 negative: a menu code is unique in a facility

**B027 Recipe**

- + B027 E2E06 a recipe uses the existing ingredients and is accepted by HQ
- Refused: B027 negative: an unverified ingredient blocks the recipe

**B028 Outlets**

- + B028 the PIC only gets the assigned facilities as a choice
- + B028 E2E06 the outlet shows its records and applications
- Refused: B028 E2E06 negative: the PIC cannot write to or read another outlet (direct call)
- Refused: B028 negative: a record of another outlet is not listed or opened

**B029 Central kitchen**

- + B029 a kitchen without a recorded certificate is shown to the outlets as a warning, not as a rule
- + B029 E2E06 a second HQ member accepts the central kitchen
- Refused: B029 E2E06 negative: a loop between kitchens is refused
- Refused: B029 negative: the same person cannot accept

**B030 Daily checklist**

- + B030 an exception asks for a CAPA
- + B030 E2E06 HQ verifies and closes the CAPA, then accepts the check
- + B030 the daily check is accepted
- Refused: B030 negative: one daily check per facility and day
- Refused: B030 E2E06 negative: the person who wrote the CAPA cannot close it (direct call)

**B031 Kitchen hygiene**

- + B031 kitchen hygiene uses the same cleaning record type; overdue is visible
- Refused: B031 negative: hygiene without evidence is refused at review

**B032 Food premises Assistant**

- + B032 E2E07 the Assistant is available to food premises
- + B032 E2E07 menu, outlet type and number of items come from the linked records
- + B032 no manufacturer-only field is asked
- + B032 E2E07 HQ approves the current version
- + B032 E2E07 HQ records a simulated handoff
- + B032 E2E07 Retrieve finds the archive record of this company
- + B032 E2E07 Renew starts from the filed application
- + B032 E2E07 Sync opens for premises
- + B032 E2E07 no application was duplicated
- Refused: B032 E2E07 negative: a record of another company is refused (direct call)
- Refused: B032 negative: a PIC of another outlet cannot open the session

### B4 SC08 OEM

**B050 Manufacturing agreement**

- + B050 a manufacturing agreement waits for the brand owner
- + B050 E2E08 the brand owner confirms for its own company
- Refused: B050 negative: the factory cannot confirm for the brand (direct call)
- Refused: B050 negative: another brand cannot see the agreement

**B051 Multi-brand products**

- + B051 E2E08 two brands have separate products
- Refused: B051 negative: an agreement with another brand is refused

**B052 Brand BOM view**

- + B052 the preview never shows quantities or suppliers and hides what was not chosen
- + B052 E2E08 a BOM change invalidates the view, the approval and the grant
- Refused: B052 E2E08 negative: before a grant the brand reads neither the view, the formula nor the BOM lines (direct call)

**B053 Brand evidence sharing**

- + B053 a brand can only ask for its own product
- + B053 E2E08 the agreement alone gives no access: the request has no content
- + B053 E2E08 the factory delivers the approved version
- + B053 E2E08 the brand sees the shared columns only
- + B053 E2E08 the old grant shows nothing after the new version
- + B053 E2E08 a revoked grant shows nothing
- + B053 E2E08 an expired grant shows nothing (prepared state)
- Refused: B053 E2E08 negative: a forged request for the other brand is refused (direct call)
- Refused: B053 E2E08 negative: brand B cannot open the grant or the view of brand A (direct call)

**B054 Manufacturing responsibility**

- + B054 a split that differs from the circular is flagged, not decided
- + B054 E2E08 the responsibility split is accepted
- Refused: B054 negative: an unknown party blocks the review

**B055 Factory and brand approval**

- + B055 E2E08 both companies approve, each for itself
- + B055 E2E08 the factory uses its own application with the linked approval
- + B055 E2E08 the two-company approval needs a new round
- Refused: B055 negative: the brand cannot approve before the factory (direct call)
- Refused: B055 negative: the factory cannot approve for the brand (direct call)

### B5 SC03 Cosmetics

**B015 Formula**

- + B015 E2E15 the accepted formula and the product BOM hold the same materials
- + B015 E2E15 after the review the BOM follows the formula with history
- Refused: B015 negative: more than 100 percent and a missing origin block the formula
- Refused: B015 negative: the same material twice is refused (direct call)

**B016 Ingredient origin**

- + B016 E2E15 two documents with different origins need a person
- + B016 E2E15 the resolved origin is accepted by QA
- Refused: B016 negative: one origin record per material
- Refused: B016 negative: an unknown origin blocks the review

**B017 Product notification**

- + B017 an unknown status stays unresolved; the screen says not connected
- + B017 E2E15 the notification reference is accepted
- Refused: B017 negative: a number that looks real is refused

**B018 Cosmetic GMP**

- + B018 the finding opens a CAPA in the existing register
- Refused: B018 negative: a finding needs a CAPA; no certificate is claimed

**B019 Formula change control**

- + B019 E2E15 the change request lists the affected records and the application
- + B019 E2E15 applying it makes formula version 2 a draft, keeps version 1 and withdraws the approval
- Refused: B019 negative: the same open request twice is refused
- Refused: B019 negative: a material that is not in the formula is refused (direct call)

### B6 SC04 Pharmaceuticals

**B020 Active pharmaceutical ingredient**

- + B020 E2E16 the active ingredient record is updated and reviewed as version 2
- Refused: B020 negative: an API without an origin record stays unresolved

**B021 Excipient**

- + B021 E2E16 one material can be recorded once per use, without a second master record
- Refused: B021 negative: the origin record of another material is refused at review

**B022 Pharmaceutical registration**

- + B022 E2E16 the registration reference is current and not called an approval
- Refused: B022 negative: a cancelled registration blocks the review

**B023 Pharmaceutical GMP**

- + B023 E2E16 the GMP reference is reviewed; it is not a certificate
- Refused: B023 negative: a next review before the review date is refused (direct call)

**B024 Formulation**

- + B024 no dosage field exists; the type says so
- + B024 E2E16 a new origin version makes the excipient, the formulation and the batch need a review, and the approval falls
- Refused: B024 negative: a second formulation of the same product is refused, and R&D cannot accept its own (direct call)

**B025 Batch traceability**

- + B025 the batch record says that it is not a release
- + B025 E2E16 the batch traces to formulation, API and excipient
- Refused: B025 negative: a wrong product for the formulation is refused (direct call)
- Refused: B025 negative: R&D cannot release a held batch (direct call)

### B7 SC05 Consumer goods

**B033 Material composition**

- + B033 E2E17 the composition is confirmed after the change
- Refused: B033 negative: a composition cannot be emptied and accepted

**B034 Components**

- + B034 the parts of a component can be traced
- Refused: B034 E2E17 negative: a component loop is refused
- Refused: B034 negative: a component code is unique

**B035 Material origin**

- + B035 E2E17 a source change reaches the component, the composition and the product
- Refused: B035 negative: an unknown origin and an unverified material stay unresolved

**B036 Manufacturing process**

- + B036 E2E17 the manufacturing process uses the shared process record
- Refused: B036 negative: a facility of another company is refused (direct call)

### B8 SC06 Logistics

**B037 Warehouse zones**

- + B037 E2E18 a retail zone is prepared by the coordinator and accepted by QA
- Refused: B037 negative: an unknown use blocks the zone

**B038 Fleet**

- + B038 E2E18 a vehicle is updated and reviewed
- Refused: B038 negative: a permit of another facility is refused (direct call)

**B039 Cargo**

- + B039 B041 E2E18 after the accepted transport record the consignment is delivered
- Refused: B039 negative: a consignment number is unique
- Refused: B039 E2E18 negative: loading without a separation check is refused

**B040 Segregation**

- + B040 the conflict opens a CAPA
- + B040 the check is tied to the plan it was made for
- + B040 E2E18 with the right vehicle and a current cleaning record the check is accepted
- Refused: B040 E2E18 negative: halal cargo in a non-halal vehicle is a conflict and cannot be accepted

**B041 Transport records**

- + B039 B041 E2E18 after the accepted transport record the consignment is delivered
- Refused: B041 negative: delivery without a transport record is refused
- Refused: B041 negative: another vehicle than planned is a problem

**B042 Warehouse cleaning and sertu**

- + B042 E2E18 a sertu record is kept with its witness and no confirmation of validity
- Refused: B042 negative: an overdue cleaning no longer covers a vehicle (prepared state)

### B9 SC07 Slaughterhouses

**B043 Livestock**

- + B043 E2E19 a livestock lot is linked to origin and documents
- Refused: B043 negative: a lot without an origin is incomplete

**B044 Animal origin**

- + B044 E2E19 the animal origin is accepted
- Refused: B044 negative: an unknown source blocks the origin

**B045 Slaughterman qualification**

- + B045 E2E19 a qualification is renewed and reviewed
- Refused: B045 negative: an expired authorization is not accepted; the issuer check is marked open

**B046 Daily slaughterhouse record**

- + B046 E2E19 QA accepts the daily record
- Refused: B046 negative: an unqualified person and an unexplained difference block the record
- Refused: B046 negative: more out than in is refused (direct call)
- Refused: B046 E2E19 negative: the supervisor cannot accept the own record (direct call)
- Refused: B046 negative: one record per site, day and shift

**B047 Halal supervision**

- + B047 an exception needs a CAPA; no religious verdict is given
- + B047 E2E19 the supervision record is accepted after the CAPA
- Refused: B047 negative: it stays blocked while the CAPA is open

**B048 Slaughterhouse traceability**

- + B048 E2E19 the output lot traces back to the farm and forward from the livestock lot
- + B048 E2E19 the recipient sees the lot number and date, not the workers or the farm
- Refused: B048 negative: an output lot without a daily record is refused at review
- Refused: B048 E2E19 negative: a company that did not receive the lot cannot be chosen (direct call)

**B049 Veterinary documents**

- + B049 E2E19 the document is reviewed
- Refused: B049 negative: an expired veterinary document cannot be accepted; no veterinary judgement is made

### B10 SC09 Medical devices

**B056 Device master**

- + B056 a new device version is a draft; no clinical statement is made
- + B056 E2E20 the device is accepted as version 2
- Refused: B056 negative: the same product and model cannot be registered twice

**B057 Device registration**

- + B057 E2E20 the registration needs a review because the device changed
- + B057 an exemption is marked for expert validation
- + B057 E2E20 the registration is current again
- Refused: B057 negative: an expired registration is not accepted

**B058 Establishment licence**

- + B058 E2E20 the establishment licence uses the shared permit record and becomes a reminder
- Refused: B058 negative: a licence type of another scheme is refused (direct call)

**B059 Component traceability**

- + B059 E2E20 an open sub-component blocks the parent
- + B059 the device traces to component, material and lot
- Refused: B059 negative: a loop in the structure is refused (direct call)

**B060 Biological material origin**

- + B060 E2E20 conflicting biological origin needs a person and an expert
- Refused: B060 negative: a component with an unresolved origin cannot be reviewed

**B061 Device quality**

- + B061 a finding blocks the review until a CAPA exists
- + B061 E2E20 the quality review is accepted and is not called a certificate
- Refused: B061 negative: a finding cannot be hidden by leaving out the text
