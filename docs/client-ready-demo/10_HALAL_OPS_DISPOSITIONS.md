# 10 · Halal Operations dispositions (HOP-001 … HOP-020)

No primary regulatory source (MPPHM/MHMS original, circulars, scheme standards) was available in this session. Nothing below is regulatory verification; every regulation-dependent rule remains **VALIDATION REQUIRED**. "Demo state" describes the current synthetic product.

| ID | Disposition this pass | Demo state / evidence | Next step (owner dept.) |
|---|---|---|---|
| HOP-001 requirement-source registry | Designed (Track B02 "Rule source") — not built | 12 readiness conditions unchanged; labelled internal | Halal Ops supplies sources; Product approves registry |
| HOP-002 material → maker → cert → SKU/BOM → facility → application graph | Unchanged; tested via regression E05–E07 | Name-only matching not used for grants; maker identity distinct from supplier is **not** modelled everywhere | Engineering (B02) |
| HOP-003 material usage approval | Unchanged | Approved-for-use ≠ halal status (existing copy) | Halal Ops policy |
| HOP-004 internal vs external status | Unchanged; existing separation kept | Mock transfer cannot set official status (m1211) | — |
| HOP-005 org / facility / scheme scope | Improved identity consistency (PM-A03) | Facilities register per org | Validation of chain/central-kitchen rules |
| HOP-006 CAPA lifecycle | Retested (A04) | 7-step CAPA, QA → HE closure | Halal Ops closure policy |
| HOP-007 synthetic-data guard | Kept; no external requests (CR-H2) | Banner + warnings | — |
| HOP-008 certificate dimensions | Unchanged (date / evidence / issuer-scope separate) | — | Recognition table (B02) |
| HOP-009 role-aware work queue | **Improved** (PM-A02) | Action vs waiting by permission | ≤3-click measurement not performed |
| HOP-010 IHCS/HAS, committee, training | Unchanged | Committee/checklist still single-company (CR-D07) | Engineering scoped fix |
| HOP-011 BOM / processing aids | Unchanged | — | Scope decision |
| HOP-012 Connect version-specific exchange | Retested (regression) | No grant inheritance | — |
| HOP-013 evidence package export | Unchanged | CSV exports exist | Proposal |
| HOP-014 renewal from actual expiry | Unchanged | Assistant Renew uses stored dates; no global 2-year rule | Official window: VALIDATION REQUIRED |
| HOP-015 historical import provenance | Unchanged; format truth improved (PM-A06) | No fabricated values | — |
| HOP-016 Food Premises | Unchanged | SC02 workspace | Scope decision |
| HOP-017 OEM/Brand | Login identity fixed | Per-brand disclosure partial | Policy |
| HOP-018 nine-scheme matrix | Not built (needs sources) | Nine schemes selectable | Halal Ops sources + expert review |
| HOP-019 cloud sources | Unchanged (simulated) | — | — |
| HOP-020 terminology JA/EN/BM | BM draft strings added | Native review pending | Native + Halal expert |

## Certificate status dictionary (current demo terms)
*Date current / expiring / expired / invalid date* (calculated in Asia/Kuala_Lumpur) · *Evidence: Not assessed / Review required / Information verified* · *Issuer & scope: verified by reviewer / not verified* · *Historical record (imported)* — never "currently valid" · *Simulated external status* — never official.

## Six Halal Ops scenarios (QA inventory, not counted as passed)
New F&B factory (J2) — automated onboarding chain · Certificate expiry (J3/J1) — automated · OEM formulation change — **gap** (no dedicated flow) · Suspected contamination → CAPA → closure — CAPA flow exists; contamination-specific containment **gap** · Multiple-outlet restaurant — SC02 exists; multi-outlet operations **gap** · Renewal via historical data (J1) — automated (m1211 + assistant).
