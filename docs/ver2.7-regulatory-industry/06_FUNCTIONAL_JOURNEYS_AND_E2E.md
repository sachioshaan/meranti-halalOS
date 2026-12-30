# 06 Functional journeys and end-to-end tests

Records are created, submitted and accepted through menus, fields and buttons, with a change of person. Some checks call a function directly on purpose, to show that hidden buttons are not the only guard. They are marked "(direct call)". States prepared by the test are marked "(prepared state)".

| Scenario | Content | Group | Checks | Result |
|---|---|---|---|---|
| B-E2E01 | Rule by date, revision, impact, withdrawal | RULES | 6 | Passed |
| B-E2E02 | Monitoring plan, test, report | MONITOR | 6 | Passed |
| B-E2E03 | Complaint and CAPA | CONTROL | 5 | Passed |
| B-E2E04 | Contract, label, licence | CONTROL | 4 | Passed |
| B-E2E05 | SC01 lot from process to application | FOOD | 13 | Passed |
| B-E2E06 | SC02 three outlets, menu, kitchen, daily check | PREMISES | 9 | Passed |
| B-E2E07 | SC02 Assistant and first application | PREMASSIST | 9 | Passed |
| B-E2E08 | SC08 two brands | OEM | 16 | Passed |
| B-E2E09 | Common functions in nine schemes | NINE, CONTROL | 21 | Passed |
| B-E2E10 | Refused access | DENY | 9 | Passed |
| B-E2E11 | Data of earlier versions | MIGRATE27 | 9 | Passed |
| B-E2E12 | Languages, sizes, keyboard | LANG27, WIDTH | 12 | Passed |
| B-E2E13 | Public files and claims | SAFE | 5 | Passed |
| B-E2E14 | Hosted Preview | SAFE (local endpoint only) | 1 | **Not verified on the hosted Preview.** It asks for a Vercel sign-in |
| B-E2E15 | SC03 formula to handoff, material change | COSMETICS | 11 | Passed |
| B-E2E16 | SC04 batch and changed origin | PHARMA | 8 | Passed |
| B-E2E17 | SC05 component to handoff | GOODS | 7 | Passed |
| B-E2E18 | SC06 wrong vehicle, delivery, cleaning | LOGISTICS | 11 | Passed |
| B-E2E19 | SC07 farm to output lot | SLAUGHTER | 12 | Passed |
| B-E2E20 | SC09 device, conflict of origin | DEVICES | 11 | Passed |

Shortcuts in the tests: the third outlet of the premises company, a second HQ member, and the closing of some CAPAs are prepared by the test, because those screens have their own suites. In PREMASSIST, Retrieve and Renew are started by function after the first screens; the complete visible Assistant path is covered for the manufacturer in `test:journeys`. SC04 ends with the approval; its handoff uses the same code as the other schemes.

## One path step by step: cosmetics

1. Sign in as Hayati (Kencana Rupa) from "More fictional companies". Industry records, "Load sample records".
2. Suri edits an origin; Imran accepts it.
3. Hayati creates an application, links formula, notification and GMP record under Evidence, and fills empty fields from them.
4. Imran and Hayati approve. Suri requests another material; the screen lists what it affects.
5. After "Apply", formula version 2 is a draft, version 1 stays readable, and the approval has ended.
6. The new version is accepted, the application approved again, and the simulated handoff recorded.

## All checks

<details><summary>RULES: 18 of 18</summary>

- B001 the library lists requirements with version, source and clause
- B001 E2E01 the version in force follows the effective date (31 March and 1 April 2026)
- B001 a requirement shows its source link, clause, state and VALIDATION REQUIRED
- B001 negative: a link without https is refused and the entries stay on the screen
- B001 a revision is saved as a draft
- B001 E2E01 an unreviewed revision changes nothing
- B001 negative: the person who submitted cannot accept (direct call)
- B001 E2E01 after another person accepts it, the new version is in force for this company
- B001 the revision survives a reload
- B001 E2E01 another company keeps the built-in version
- B002 an impact assessment lists the facilities, applications and records of the company
- B002 negative: it cannot be closed while a line is undecided
- B002 an affected record needs a finished task
- B002 E2E01 a second person closes the assessment
- B002 the built-in versions are untouched and old versions stay visible
- B001 E2E01 rollback: retiring the revision brings the earlier version back and keeps the record
- B001 negative: Procurement cannot record a revision (direct call)
- RULES no page error and no request to another host

</details>

<details><summary>MONITOR: 16 of 16</summary>

- B003 E2E02 a monitoring plan shows that the tests apply, which ones and who samples
- B003 the next sample date appears as a task
- B003 E2E02 a product outside the rule needs no sampling fields and is not forced
- B003 negative: no test can be planned for a product outside the rule
- B004 negative: a sampling date in the future is refused
- B004 E2E02 an unclear result keeps the test unresolved
- B004 negative: the person who entered the result cannot accept it (direct call)
- B004 E2E02 another person accepts a complete result
- B004 the report is due on the 15th of the next month, also over the year end
- B004 E2E02 the report is recorded as simulated
- B003 E2E02 after the first complete test the plan asks for porcine DNA only
- B004 negative: a detected result cannot be accepted
- B004 a CAPA opens from the result
- B004 the rejected test stays in the history
- B003 B004 negative: Procurement cannot plan or record tests (direct call)
- MONITOR no page error and no request to another host

</details>

<details><summary>CONTROL: 20 of 20</summary>

- B005 negative: the same complaint cannot be registered twice
- B005 an urgent complaint is a high task
- B005 E2E03 negative: it cannot be closed before the CAPA exists
- B005 E2E03 a retry returns the same CAPA
- B005 E2E03 negative: it cannot be closed while the CAPA is open
- B005 E2E03 after the CAPA is verified and closed, the Halal Executive closes the complaint
- B005 E2E03 negative: R&D cannot close or reopen a complaint (direct call)
- B006 negative: an end date before the start is refused
- B006 E2E04 a contract is reviewed, shows that it is not a signature and becomes a reminder
- B006 the required content of a storage contract is marked for expert validation
- B007 negative: an item that nobody checked blocks the review
- B007 E2E04 changing an accepted label starts version 2 and removes the acceptance
- B007 the two versions can be compared
- B008 negative: a permit of another scheme is refused
- B008 E2E04 a licence is recorded, reviewed and says that no official check was made
- B008 records that are not linked do not block an application
- B008 E2E04 an expired linked licence blocks readiness and tells the person
- B008 the application shows the problem
- B008 E2E09 an area can be marked as not applicable with a reason
- CONTROL no page error and no request to another host

</details>

<details><summary>PREMASSIST: 12 of 12</summary>

- B032 E2E07 the Assistant is available to food premises
- B032 E2E07 menu, outlet type and number of items come from the linked records
- B032 no manufacturer-only field is asked
- B032 E2E07 HQ approves the current version
- B032 E2E07 HQ records a simulated handoff
- B032 E2E07 Retrieve finds the archive record of this company
- B032 E2E07 negative: a record of another company is refused (direct call)
- B032 E2E07 Renew starts from the filed application
- B032 negative: a PIC of another outlet cannot open the session
- B032 E2E07 Sync opens for premises
- B032 E2E07 no application was duplicated
- PREMASSIST no page error and no request to another host

</details>

<details><summary>FOOD: 24 of 24</summary>

- B009 negative: a step without a halal control blocks the review
- B009 E2E05 a versioned process is reviewed by another person
- B011 E2E05 a processing aid uses the existing material, not a copy
- B011 negative: the same material and use cannot be listed twice
- B011 negative: a pharmaceutical use is refused for a food company
- B012 Procurement can prepare packaging; an unknown origin blocks the review
- B012 negative: Procurement cannot accept it (direct call)
- B012 E2E05 packaging is accepted by QA
- B013 negative: a personal name is refused as worker ID
- B013 E2E05 a food handler is linked to the existing training record
- B014 sertu is separate from ordinary cleaning and needs the competent person; validity is never confirmed
- B014 negative: a future cleaning date is refused (direct call)
- B014 E2E05 an ordinary cleaning record is accepted
- B010 negative: a lot without the BOM material, or with another one, is incomplete
- B010 E2E05 the lot traces back to the process, the aid, the packaging and the material
- B010 negative: a lot number is unique
- E2E05 six linked records are current in the application
- E2E05 empty fields are filled from the linked records and can still be edited
- E2E05 changing the process makes the lot and the application need a new review
- E2E05 after the re-check the lot is current again as version 2
- B010 E2E05 a lot can be held; release needs a closed CAPA
- E2E05 all records survive a reload
- E2E05 negative: another company cannot see, change or link these records (direct call)
- FOOD no page error and no request to another host

</details>

<details><summary>PREMISES: 22 of 22</summary>

- B027 negative: an unverified ingredient blocks the recipe
- B027 E2E06 a recipe uses the existing ingredients and is accepted by HQ
- B026 a displayed item outside the declared menu is flagged, with the rule
- B026 E2E06 the menu item is accepted
- B026 negative: a menu code is unique in a facility
- B028 the PIC only gets the assigned facilities as a choice
- B028 E2E06 the outlet shows its records and applications
- B028 E2E06 negative: the PIC cannot write to or read another outlet (direct call)
- B028 negative: a record of another outlet is not listed or opened
- B029 a kitchen without a recorded certificate is shown to the outlets as a warning, not as a rule
- B029 E2E06 negative: a loop between kitchens is refused
- B029 negative: the same person cannot accept
- B029 E2E06 a second HQ member accepts the central kitchen
- E2E06 a recipe change flags the menu, the outlet and the kitchen
- B030 an exception asks for a CAPA
- B030 negative: one daily check per facility and day
- B030 E2E06 negative: the person who wrote the CAPA cannot close it (direct call)
- B030 E2E06 HQ verifies and closes the CAPA, then accepts the check
- B030 the daily check is accepted
- B031 kitchen hygiene uses the same cleaning record type; overdue is visible
- B031 negative: hygiene without evidence is refused at review
- PREMISES no page error and no request to another host

</details>

<details><summary>COSMETICS: 22 of 22</summary>

- B015 negative: more than 100 percent and a missing origin block the formula
- B015 negative: the same material twice is refused (direct call)
- B016 E2E15 two documents with different origins need a person
- B016 E2E15 the resolved origin is accepted by QA
- B016 negative: one origin record per material
- B016 negative: an unknown origin blocks the review
- B015 E2E15 the accepted formula and the product BOM hold the same materials
- B017 negative: a number that looks real is refused
- B017 an unknown status stays unresolved; the screen says not connected
- B017 E2E15 the notification reference is accepted
- B018 negative: a finding needs a CAPA; no certificate is claimed
- B018 the finding opens a CAPA in the existing register
- E2E15 the application is approved with formula and notification taken from the records
- B019 E2E15 the change request lists the affected records and the application
- B019 negative: the same open request twice is refused
- B019 negative: a material that is not in the formula is refused (direct call)
- B019 E2E15 applying it makes formula version 2 a draft, keeps version 1 and withdraws the approval
- B015 E2E15 after the review the BOM follows the formula with history
- E2E15 after the new approval the simulated handoff is recorded
- E2E15 negative: another manufacturer cannot use this product or read the formula (direct call)
- E2E15 negative: a supplier has no access to the formula
- COSMETICS no page error and no request to another host

</details>

<details><summary>OEM: 27 of 27</summary>

- B050 a manufacturing agreement waits for the brand owner
- B050 negative: the factory cannot confirm for the brand (direct call)
- B050 negative: another brand cannot see the agreement
- B050 E2E08 the brand owner confirms for its own company
- B051 negative: an agreement with another brand is refused
- B051 E2E08 two brands have separate products
- B052 the preview never shows quantities or suppliers and hides what was not chosen
- B052 E2E08 negative: before a grant the brand reads neither the view, the formula nor the BOM lines (direct call)
- B053 a brand can only ask for its own product
- B053 E2E08 negative: a forged request for the other brand is refused (direct call)
- B053 E2E08 the agreement alone gives no access: the request has no content
- B053 E2E08 the factory delivers the approved version
- B053 E2E08 the brand sees the shared columns only
- B053 E2E08 negative: brand B cannot open the grant or the view of brand A (direct call)
- B054 a split that differs from the circular is flagged, not decided
- B054 negative: an unknown party blocks the review
- B054 E2E08 the responsibility split is accepted
- B055 negative: the brand cannot approve before the factory (direct call)
- B055 negative: the factory cannot approve for the brand (direct call)
- B055 E2E08 both companies approve, each for itself
- B055 E2E08 the factory uses its own application with the linked approval
- B052 E2E08 a BOM change invalidates the view, the approval and the grant
- B053 E2E08 the old grant shows nothing after the new version
- B055 E2E08 the two-company approval needs a new round
- B053 E2E08 a revoked grant shows nothing
- B053 E2E08 an expired grant shows nothing (prepared state)
- OEM no page error and no request to another host

</details>

<details><summary>PHARMA: 18 of 18</summary>

- B020 E2E16 the active ingredient record is updated and reviewed as version 2
- B020 negative: an API without an origin record stays unresolved
- B021 negative: the origin record of another material is refused at review
- B021 E2E16 one material can be recorded once per use, without a second master record
- B022 negative: a cancelled registration blocks the review
- B022 E2E16 the registration reference is current and not called an approval
- B023 negative: a next review before the review date is refused (direct call)
- B023 E2E16 the GMP reference is reviewed; it is not a certificate
- B024 negative: a second formulation of the same product is refused, and R&D cannot accept its own (direct call)
- B024 no dosage field exists; the type says so
- B025 the batch record says that it is not a release
- B025 E2E16 the batch traces to formulation, API and excipient
- B025 negative: a wrong product for the formulation is refused (direct call)
- E2E16 the application is approved
- B024 E2E16 a new origin version makes the excipient, the formulation and the batch need a review, and the approval falls
- E2E16 QA re-checks each record; the application needs a new approval
- B025 negative: R&D cannot release a held batch (direct call)
- PHARMA no page error and no request to another host

</details>

<details><summary>LOGISTICS: 20 of 20</summary>

- B037 negative: an unknown use blocks the zone
- B037 E2E18 a retail zone is prepared by the coordinator and accepted by QA
- B038 negative: a permit of another facility is refused (direct call)
- B038 E2E18 a vehicle is updated and reviewed
- B039 negative: a consignment number is unique
- B039 E2E18 negative: loading without a separation check is refused
- B040 E2E18 negative: halal cargo in a non-halal vehicle is a conflict and cannot be accepted
- B040 the conflict opens a CAPA
- B040 the check is tied to the plan it was made for
- B040 E2E18 with the right vehicle and a current cleaning record the check is accepted
- B041 negative: delivery without a transport record is refused
- B041 negative: another vehicle than planned is a problem
- B039 B041 E2E18 after the accepted transport record the consignment is delivered
- B042 E2E18 a sertu record is kept with its witness and no confirmation of validity
- B042 negative: an overdue cleaning no longer covers a vehicle (prepared state)
- E2E18 negative: another client cannot be chosen for this consignment (direct call)
- E2E18 the client reads its delivery summary only
- E2E18 negative: a distributor role has no access to logistics records
- E2E18 the logistics application is handed off (simulated) with vehicle and cleaning taken from the records
- LOGISTICS no page error and no request to another host

</details>

<details><summary>GOODS: 13 of 13</summary>

- B034 E2E17 negative: a component loop is refused
- B034 negative: a component code is unique
- B034 the parts of a component can be traced
- B035 negative: an unknown origin and an unverified material stay unresolved
- B035 E2E17 a source change reaches the component, the composition and the product
- B033 E2E17 the composition is confirmed after the change
- B033 negative: a composition cannot be emptied and accepted
- B036 negative: a facility of another company is refused (direct call)
- B036 E2E17 the manufacturing process uses the shared process record
- E2E17 the application is handed off (simulated)
- E2E17 a supplier change after filing is recorded on the filed application, which stays locked
- E2E17 the standard for consumer goods is shown by version and no earlier certificate is cancelled
- GOODS no page error and no request to another host

</details>

<details><summary>SLAUGHTER: 23 of 23</summary>

- B049 negative: an expired veterinary document cannot be accepted; no veterinary judgement is made
- B049 E2E19 the document is reviewed
- B044 negative: an unknown source blocks the origin
- B044 E2E19 the animal origin is accepted
- B043 E2E19 a livestock lot is linked to origin and documents
- B043 negative: a lot without an origin is incomplete
- B045 negative: an expired authorization is not accepted; the issuer check is marked open
- B045 E2E19 a qualification is renewed and reviewed
- B046 negative: an unqualified person and an unexplained difference block the record
- B046 negative: more out than in is refused (direct call)
- B046 E2E19 negative: the supervisor cannot accept the own record (direct call)
- B046 E2E19 QA accepts the daily record
- B046 negative: one record per site, day and shift
- B047 an exception needs a CAPA; no religious verdict is given
- B047 negative: it stays blocked while the CAPA is open
- B047 E2E19 the supervision record is accepted after the CAPA
- B048 negative: an output lot without a daily record is refused at review
- B048 E2E19 the output lot traces back to the farm and forward from the livestock lot
- B048 E2E19 negative: a company that did not receive the lot cannot be chosen (direct call)
- B048 E2E19 the recipient sees the lot number and date, not the workers or the farm
- E2E19 the slaughterhouse application is handed off (simulated)
- E2E19 a changed veterinary document reaches the lot, the day and the output
- SLAUGHTER no page error and no request to another host

</details>

<details><summary>NINE: 22 of 22</summary>

- E2E09 PR: own company with regulatory library, control registers and its own industry records
- E2E09 PR: the application shows the areas of its scheme and an unlinked area does not block
- E2E09 PM: own company with regulatory library, control registers and its own industry records
- E2E09 PM: the application shows the areas of its scheme and an unlinked area does not block
- E2E09 OEM: own company with regulatory library, control registers and its own industry records
- E2E09 OEM: the application shows the areas of its scheme and an unlinked area does not block
- E2E09 SC03: own company with regulatory library, control registers and its own industry records
- E2E09 SC03: the application shows the areas of its scheme and an unlinked area does not block
- E2E09 SC04: own company with regulatory library, control registers and its own industry records
- E2E09 SC04: the application shows the areas of its scheme and an unlinked area does not block
- E2E09 SC05: own company with regulatory library, control registers and its own industry records
- E2E09 SC05: the application shows the areas of its scheme and an unlinked area does not block
- E2E09 SC06: own company with regulatory library, control registers and its own industry records
- E2E09 SC06: the application shows the areas of its scheme and an unlinked area does not block
- E2E09 SC07: own company with regulatory library, control registers and its own industry records
- E2E09 SC07: the application shows the areas of its scheme and an unlinked area does not block
- E2E09 SC09: own company with regulatory library, control registers and its own industry records
- E2E09 SC09: the application shows the areas of its scheme and an unlinked area does not block
- E2E09 dedicated records appear only in their own scheme (BUY-A also runs premises and OEM work)
- E2E09 every type of the engine is reachable by at least one scheme
- B001 to B061 all have a record type, except B032 (Assistant)
- NINE no page error and no request to another host

</details>

<details><summary>MIGRATE27: 10 of 10</summary>

- E2E11 data saved by Ver 2.5 opens with every record
- E2E11 opening Ver 2.5 data again changes nothing
- E2E11 data saved by Ver 2.6 opens with every record
- E2E11 opening Ver 2.6 data again changes nothing
- E2E11 adding the fictional companies three times creates them once
- E2E11 the added people are still there after a reload
- E2E11 loading the samples twice is refused the second time
- E2E11 a full storage is reported to the person (fault injected)
- E2E11 after a demo reset the original fifteen identities are listed
- MIGRATE27 no page error and no request to another host

</details>

<details><summary>LANG27: 9 of 9</summary>

- E2E12 every name, field, choice, step and state exists in English, Japanese and Malay (draft)
- E2E12 unsaved entries stay when the language changes
- E2E12 the saved value is the same in all languages
- E2E12 the open record is still open after a reload
- E2E12 no English sentence is left on the Japanese forms
- E2E12 the form works with the keyboard and focus is kept after a choice
- E2E12 focus stays on the field after the screen updates
- E2E12 no automatic accessibility finding (WCAG A and AA) on list, detail and form
- LANG27 no page error and no request to another host

</details>

<details><summary>WIDTH1440: 2 of 2</summary>

- E2E12 1440px: no sideways scrolling on list, detail and form of eight companies in three languages
- WIDTH1440 no page error and no request to another host

</details>

<details><summary>DEVICES: 22 of 22</summary>

- B056 a new device version is a draft; no clinical statement is made
- B056 E2E20 the device is accepted as version 2
- B056 negative: the same product and model cannot be registered twice
- B057 E2E20 the registration needs a review because the device changed
- B057 an exemption is marked for expert validation
- B057 negative: an expired registration is not accepted
- B057 E2E20 the registration is current again
- B058 E2E20 the establishment licence uses the shared permit record and becomes a reminder
- B058 negative: a licence type of another scheme is refused (direct call)
- B060 E2E20 conflicting biological origin needs a person and an expert
- B060 negative: a component with an unresolved origin cannot be reviewed
- B059 E2E20 an open sub-component blocks the parent
- B059 negative: a loop in the structure is refused (direct call)
- B059 the device traces to component, material and lot
- B061 a finding blocks the review until a CAPA exists
- B061 negative: a finding cannot be hidden by leaving out the text
- B061 E2E20 the quality review is accepted and is not called a certificate
- E2E20 the application is approved with registration and components from the records
- E2E20 a component change withdraws the approval
- E2E20 after the new review the simulated handoff is recorded
- E2E20 negative: another company cannot read or change components (direct call)
- DEVICES no page error and no request to another host

</details>

<details><summary>WIDTH768: 2 of 2</summary>

- E2E12 768px: no sideways scrolling on list, detail and form of eight companies in three languages
- WIDTH768 no page error and no request to another host

</details>

<details><summary>WIDTH390: 2 of 2</summary>

- E2E12 390px: no sideways scrolling on list, detail and form of eight companies in three languages
- WIDTH390 no page error and no request to another host

</details>

<details><summary>SAFE: 7 of 7</summary>

- E2E13 the new files make no network call and load nothing
- E2E13 links lead only to the official site
- E2E13 no price, plan or competitor text is in the new files
- E2E13 no record screen claims an official approval, a certificate or a release
- E2E13 every record screen says that it is internal and fictional
- E2E14 the build endpoint answers
- SAFE no page error and no request to another host

</details>

<details><summary>WIDTH360: 2 of 2</summary>

- E2E12 360px: no sideways scrolling on list, detail and form of eight companies in three languages
- WIDTH360 no page error and no request to another host

</details>

<details><summary>DENY: 10 of 10</summary>

- E2E10 2238 refused direct calls over all 41 record types: other company, supplier, distributor, operator, inactive member, unknown action, forged facility, stale state
- E2E10 the refused calls changed nothing
- E2E10 new role Logistics Coordinator: may prepare, may not accept
- E2E10 new role Slaughterhouse Supervisor: may prepare, may not accept
- E2E10 Procurement prepares only packaging and contracts and accepts nothing
- E2E10 a brand owner cannot create factory records
- E2E10 invalid dates, numbers, foreign products, empty names and duplicate evidence are refused
- E2E10 text is shown as text; an older open copy cannot overwrite a newer one
- E2E10 the export holds the own records only
- DENY no page error and no request to another host

</details>
