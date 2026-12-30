# 03 Coverage matrix

IDs come from Product Bible Ver 1.0 (Notion, read 2026-12-23). Earlier rows in `docs/client-ready-demo/03_COVERAGE_MATRIX.md` stay valid; this file records what Ver 2.3 adds. "Tested" means automated checks on fictional data.

**CN13 and MA05 to MA08 are resolved.** In the Bible these numbers appear only as acceptance conditions (AC-CN13 to 20, AC-MA05 to 08). They are not capabilities, so no feature was missing.

| Bible IDs | Added evidence in Ver 2.3 | State |
|---|---|---|
| OS01 to 04 | AT-12, AT-15, J2 (company, facility, invitation) | Tested; scheme content VALIDATION REQUIRED |
| OS05 to 07 | J1, J2, J5, AT-03 | Tested |
| OS08 to 10 | J2 (own supplier, ingredient, BOM), J3 | Tested |
| OS11 to 13 | AT-02, J4 (CAPA to closure) | Tested, no OCR |
| OS14 to 16 | J2 (training), AT-08 | Tested; governance content VALIDATION REQUIRED |
| OS17 to 19 | J4, J1, J5 | Tested |
| OS20 to 22 | AT-09, AT-12 | Tested, browser log only |
| OS23, 24 | J2, AT-02; clauses in the scheme guide | Tested; references VALIDATION REQUIRED |
| CN01, 02 | J2 (invitation inside a company), J6 direct and through a distributor | Tested, simulated |
| CN03 to 05 | J3 | Tested |
| CN06 to 08 | J4 | Tested |
| CN09, 10 | J1, J3 (return withdraws the grant) | Tested |
| CN11 | OEM home and scheme run | Demo depth; per-brand sharing rules open |
| CN12 | none added | Demo only, no dedicated test |
| MA01 to 04 | J1, AT-01, AT-02, Sync run on three systems | Tested, simulated |
| AC-MA05 to 08 | AT-02 (repeat import), J1 (lineage), AT-29 (keyboard), Sync labels | Tested |

## Roles

| Identity | Allowed and tested | Refused and tested |
|---|---|---|
| Aina, Hana (Halal Executive) | request, accept, prepare, approve, close | approve before QA; other company |
| Farah, Zul (QA) | review, reject, verify | close CAPA |
| Nora (Procurement) | create request, view certificates | Assistant, preparation, internal review, approval settings |
| Irfan (R&D) | prepare | approve, file, approval settings |
| Hazim (Supplier QA) | product, certificate version, notice, grant | buyer applications, Assistant |
| Lia (Supplier Sales) | own home | evidence, certificate, notice |
| Adil, Danial (Distributor) | deliver (Adil) | buyer applications, CAPA |
| Maya, Bela, Siti, Rahim | own home; Siti prepares a premises application | manufacturer applications |
| Sachio (operator) | view build | every company action |

## Halal Operations items

| ID | Ver 2.3 |
|---|---|
| HOP-001, 018 | Sources and clauses collected in 07; expert review pending |
| HOP-002, 011 | Maker recorded separately from supplier for own ingredients; processing-aid policy open |
| HOP-004, 007, 008, 012, 015 | Kept and retested |
| HOP-005, 010 | Company scope done; facility access rules open |
| HOP-006 | CAPA completed through the interface (J4) |
| HOP-009 | Click counts in 04 |
| HOP-014 | Expiry typed by a person; no official window applied |
| HOP-003, 013, 016, 017, 019, 020 | Unchanged, see the earlier dispositions |

## QA items

QA-006: J2. QA-007: J6. QA-008: J1. QA-009: AT-02. QA-010: J1 and extension suite, manual check pending. QA-011: AT-15, AT-21. QA-012: AT-08, AT-23. QA-013: AT-17, AT-29, native review pending. QA-014: 09. QA-015: no request to another host in any completion group. QA-016: AT-21, browser only. QA-017: 07, expert pending. QA-018: user test pending. QA-019: 08.
