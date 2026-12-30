# 03 · Coverage matrix (candidate bc468bb)

IDs are the Product Bible Ver 1.0 IDs (Notion, read 2026-12-21). Only IDs and short titles are reproduced here.
**Evidence**: TESTED = automated check executed on this candidate (suite named) · DEMO IMPLEMENTED = present and reachable, no dedicated new check · SIMULATED = fictional data / no live system · VALIDATION REQUIRED = needs expert, native or CEO input · PLANNED = not built.
Passing tests mean the synthetic demo behaves as specified; they are **not** regulatory verification or customer validation.

## Core Halal OS (OS01–OS24)

| IDs | Area | Evidence on candidate | State |
|---|---|---|---|
| OS01–04 | My Work, Company/Premise, Users/Roles, Scheme Setup | client-ready CR-A02/A03 (15 identities), m309 IA-01…07, restore-core facilities | TESTED · scheme content VALIDATION REQUIRED |
| OS05–07 | Application, Renewal, Certificate | restore-core (applications workspace, 8 tabs, readiness), assistant-fix (renew), regression certificate checks | TESTED (demo depth) · official status SIMULATED |
| OS08–10 | Ingredients, Suppliers, Products/BOM | regression E01–E07, v010, m1211 HDI match | TESTED |
| OS11–13 | Document intelligence, Audit, CAPA | v010 DOC-*, restore-core CAPA, CR-A04 | TESTED (rule-based, no OCR) |
| OS14–16 | Training, Governance, Risk & Control | restore-core (training scoped) | DEMO IMPLEMENTED · committee/checklist still single-company (CR-D07) |
| OS17–19 | Change, Traceability, Approval workflow | regression E07 (QA/HE gate), restore-core approval settings | TESTED |
| OS20–22 | Audit log, Task automation, Reporting | CR-A01/A05 audit assertions, m309 FLOW | TESTED (browser log, not tamper-evident) |
| OS23–24 | Data onboarding, Regulatory references | onboarding 39 + report 17, studio 20, v010 | TESTED · references fictional/VALIDATION REQUIRED |

## MERANTI Connect (CN01–CN13)

| IDs | Evidence | State |
|---|---|---|
| CN01–02 Network, Relationships | restore-core invitations, m309 | TESTED |
| CN03–05 Profiles, Exchange, Updates | regression E01–E07 (request → evidence → grant → delivery) | TESTED |
| CN06–08 Change events, Mapping, Impact | regression E05–E07, assistant-fix (renew impact) | TESTED |
| CN09–10 Permissioned sharing, Exchange tasks | regression grant/revoke/stale, CR-A01 (Procurement request), CR-A02 | TESTED |
| CN11 OEM collaboration | m309 IA-03 (OEM/Brand nav) | DEMO IMPLEMENTED · per-brand scope partly (HOP-017) |
| CN12 Network analytics | — | DEMO IMPLEMENTED, not tested |
| CN13 (listed in Bible) | — | Not mapped in this pass — VALIDATION REQUIRED |

## Schemes (SC01–SC09)
SC01 F&B, SC02 Food Premises, SC03 Cosmetics, SC04 Pharma, SC05 Consumer goods, SC06 Logistics, SC07 Slaughterhouses, SC08 OEM, SC09 Medical devices — all nine selectable and labelled (m1211 INT-13 mock form accepts nine codes; restore-core scheme guide). **Scheme-specific controls and official checklists: VALIDATION REQUIRED** (see [10](10_HALAL_OPS_DISPOSITIONS.md)).

## Assistant, HDI, Integrations

| IDs | Evidence | State |
|---|---|---|
| MA01 Retrieve · MA02 Renew · MA03 Apply · MA04 Sync | assistant 47, assistant-fix 22 | TESTED · rule-based, SIMULATED externals |
| MA05–MA08 (listed in Bible) | — | Not mapped in this pass |
| HDI01–07 | hdi-parsers 11, m1211 HDI (scenarios A–E, rollback, limits) | TESTED · source bytes not durably stored (stated) |
| INT01–03 MYeHALAL / MyHALALINGREDIENTS / e-Cert | assistant Sync, m1211 | SIMULATED |
| INT04 Browser connector | m1211 BCP, extension 8 (local MV3, localhost only) | TESTED (automated); manual approved-transfer walk-through not done |
| INT05 Cloud/ERP/QMS/PLM | — | PLANNED / out of scope |

## QA-006 … QA-019

| QA ID | Candidate evidence | Result |
|---|---|---|
| QA-006 OS-only | onboarding/studio/v010/restore-core | Automated PASS; nine-scheme depth VALIDATION REQUIRED |
| QA-007 Connect-only | regression E01–E07, m309 supplier/distributor | Automated PASS |
| QA-008 OS+Connect+Assistant | assistant, assistant-fix, m1211 INT | Automated PASS |
| QA-009 Imports A–E | m1211 HDI, hdi-parsers, CR-A05-3, CR-A06 | Automated PASS |
| QA-010 Connector | m1211 BCP, extension | Automated PASS; manual not done |
| QA-011 15 users | CR-A01/A02/A03 (all 15) + m309 IA | Automated PASS for request/work/identity; not every role-specific task |
| QA-012 Data integrity | CR-A03-6, CR-A05-2, HDI rollback | Partial |
| QA-013 UX / i18n / a11y | CR-A05 alert role, CR-A07, assistant-fix axe checks | Partial; native review pending |
| QA-014 Responsive / browsers | Screenshots 1440/768/390 (Chromium emulation) | Chromium only; Firefox/WebKit/Edge **not run** |
| QA-015 Stability / no external requests | CR-H1/H2 | PASS (Chromium) |
| QA-016 Negative authorization | CR-A01-2/3, CR-A03-4, CR-A09, m309 SEC | PASS (client-side only) |
| QA-017 Expert scheme review | — | NOT PERFORMED |
| QA-018 Client demo acceptance | Scripted automated paths only | Human UAT NOT PERFORMED |
| QA-019 Pilot readiness | Design docs [06](06_TRACK_B_BACKEND_DESIGN.md) | Design only — Pilot NO GO |

## 15 identities

| User | Org (canonical) | Role | Checked on candidate |
|---|---|---|---|
| Aina | Nusantara Foods (BUY-A) | Halal Executive | identity, request create, cert review action, CAPA source |
| Farah | Nusantara Foods | QA | identity, request denied, cert review action, no renewal CTA |
| Nora | Nusantara Foods | Procurement | identity, **request create**, cert review → waiting |
| Irfan | Nusantara Foods | R&D | identity, request denied with reason, cert review → waiting |
| Hana / Zul | Harbor Foods (BUY-B) | HE / QA | identity (was "Demo" at login), resume after reload |
| Hazim / Lia | Evergreen Ingredients (SUP-A) | Supplier QA / Sales | identity, request denied |
| Adil / Danial | Meridian Distribution (DIST-A) | Distributor Ops / QA | identity, request denied |
| Maya | Fictional OEM Factory (OEM-A) | OEM Factory QA | identity (login label fixed), request denied |
| Bela | Fictional Brand Studio (BRAND-A) | Brand Owner QA | identity (login label fixed), request denied |
| Siti / Rahim | Kampung Kitchen (PREM-A) | Premises PIC / Restaurant HQ | identity, moved BUY-A membership unused, request denied |
| Sachio | MERANTI platform (no company) | Administrator | platform context, all business actions denied |

## Customer journeys

| Journey | Covered by | Status |
|---|---|---|
| J1 renewal (existing certified company) | assistant-fix (Renew → impact → QA/HE → readiness), m1211 HDI scenario A → Renew | Automated chain PASS; scripted demo in [08](08_CLIENT_DEMO_PLAYBOOK.md) |
| J2 first-time applicant (OS-only) | onboarding e2e 17, studio 20, v010 ONB-* | Automated PASS |
| J3 material/certificate change | regression E01–E07 (revise → grant → delivery → impact → QA → HE) | Automated PASS |
| Amendment end-to-end | restore-core application types | DEMO IMPLEMENTED; no new chained test |

Proposed product KPIs (setup ≥90 %, task completion ≥90 %, −70 % renewal time, ≥95 % extraction accuracy) were **not measured**; no values are claimed.
