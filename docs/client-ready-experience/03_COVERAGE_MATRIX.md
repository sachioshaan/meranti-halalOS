# 03 Coverage matrix

## Roles (J6b + client-ready CR-A01–A03, actual fixture IDs)

| Identity | Organization | Role | Permitted (tested) | Denied (tested) |
|---|---|---|---|---|
| aina | BUY-A Nusantara Foods | Halal Executive | request create, readiness fix, approvals (J1), publish, checklist | approve before QA step (J1) |
| farah | BUY-A | Quality Assurance | QA approval, impact verify, certificate review | request create |
| nora | BUY-A | Procurement | request create | Assistant Retrieve routes, application save (APP-06a) |
| irfan | BUY-A | R&D | Assistant Retrieve routes (unchanged) | request create |
| hana / zul | BUY-B Harbor Foods | HE / QA | own checklist and exports only | see BUY-A requests or data (CON-UX01, DATA-01/02) |
| hazim | SUP-A | Supplier QA | act on the request (CON-UX01) | Assistant (AS-05) |
| lia | SUP-A | Supplier Sales | — | supplier QA action |
| adil / danial | DIST-A | Distributor Ops / QA | own navigation | buyer request, BUY-A checklist |
| maya / bela | OEM-A / BRAND-A | OEM QA / Brand QA | own navigation | buyer request, BUY-A checklist |
| siti / rahim | PREM-A | Premises PIC / Restaurant HQ | own navigation (premises apps tested in restore-core) | buyer request, BUY-A checklist |
| sachio | PLATFORM | Demo operator | read build info | any company mutation or export (DATA-02, CR-A03-4) |

## Schemes

All nine (SC01 Food & Beverage Products … SC09 Medical Devices, as in `RS_SCHEMES`) are selectable and carry differentiated demo
fields marked VALIDATION REQUIRED (J6a). Only SC01 (F&B) and SC02 (Food Premises) have exercised workflows; the other
seven are demo structures, not verified regulatory implementations.

## QA-006–019

| QA | Coverage this sprint |
|---|---|
| QA-006 | J2 partial (OS-only draft, no Connect dependency), J5 partial |
| QA-007 | Not run as one journey (existing v010 Connect scenarios) |
| QA-008 | J1 (retrieve → renewal → impact → approval → simulated handoff) |
| QA-009 | m1211 HDI A–E + HDI-UX01–03 |
| QA-010 | Existing m1211 BCP + extension suites; manual human check still pending |
| QA-011 | J6b, CR-A01–A03, DATA-02 |
| QA-012 | DATA-03 (legacy upgrade twice + reload) |
| QA-013 | AS-*, APP-*, PM-209a/b |
| QA-014 | Chromium only at 1440/768/390/360; other browsers BLOCKED |
| QA-015 | Suite timings in 07; J1 ran in ≈1.5–1.9 s of scripted time (not a user metric) |
| QA-016 | Client-side negative guards only; server security not tested (no server) |
| QA-017 | Not done (see PM-210) |
| QA-018 | Automated journeys only; no human UAT; no engineer walkthrough recorded |
| QA-019 | Track B delta in 06; real-data Pilot NO GO |

## HOP-001–020

No new dispositions this sprint beyond: HOP-002/005/010 (organization scoping of checklist/committee/exports, PM-205),
HOP-009 (role-aware priority, PM-208), HOP-014 (renewal from recorded expiry exercised in J1), HOP-015 (HDI review
filters). All other HOP items keep the R2 disposition in `docs/client-ready-demo/10_HALAL_OPS_DISPOSITIONS.md`. Expert
review: **not performed**.

## Bible IDs

CN13 and MA05–08 remain unmapped: the Product Bible was not re-read in this sprint, so they stay "pending authoritative source".
