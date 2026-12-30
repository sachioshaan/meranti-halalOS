# MERANTI Rebuild: Decisions Log

Rule: every deviation from `MERANTI_Kiro_Cloud_Knowledgebase_and_Workplan` is recorded here. Status values: DECIDED (by a named person, for demo scope), OPEN (needs a human), BLOCKED.
Names follow the people's own spelling: Chio (technical lead), Ryo (CEO), Aina (halal expert). Source documents spell Chio's name "Chino"; that spelling is kept only inside direct quotes.

## Decided

| ID | Decision | By / date | Scope and caveats |
|---|---|---|---|
| D-01 | **G7 interpreted: keep the UI and flows, rebuild the code (Option B).** Build a new typed app (TypeScript, Next.js on Vercel, Supabase) as vertical slices. The existing demo stays as specification, regression oracle and fallback until a slice reaches parity. | Chio, 30 Dec 2026 | Why: the current demo is one 838 KB `index.html` with 623 global functions, wrapper chains and browser-side authorization (see `ARCHITECTURE_CURRENT.md`). It cannot be hardened for production. Ryo has not yet confirmed this reading of "recreate" (work plan I5). |
| D-02 | Stack: Supabase (Postgres, Auth, Storage) with Next.js on Vercel. Django/AWS (TSD OD-01, ADR-001, ADR-005) is not used for this demo. | Chio, 30 Dec 2026 | Demo scope only. Chio's written acknowledgement for any release beyond preview is still required (work plan S2, I4). Hosting (ADR-010), identity (ADR-007) and region (ADR-006) stay formally OPEN. |
| D-03 | Environments: a dev-only Supabase project and a dev-only OpenAI key. Nothing from Production is reused. Preview and Development get dev credentials only. | Chio, 30 Dec 2026 | Matches TSD 14.1. |
| D-04 | Priority: the web app first, the Chrome extension afterwards (Phase 4). | Chio, 30 Dec 2026 | |
| D-05 | Floating demo panel: "Demo Only" and "Fill with Demo Data" move out of page content into one collapsible floating panel, shown only when `NEXT_PUBLIC_DEMO_MODE=true`. AI-generated, simulated and awaiting-review labels (AI5) stay inline. | Chio request, 30 Dec 2026 | Proposed design accepted implicitly; confirm when building. |
| D-06 | Language review: no "machine-drafted, review pending" labels on BM and JP strings for now. The missing native review is listed under known issues (T5.5). | Chio, 30 Dec 2026 | |
| D-07 | Repository layout: this repo (`sachioshaan/meranti-halalOS`) is the home of the rebuild. The imported demo source keeps its layout. `Docs/` was renamed `references/` to avoid a case collision with `docs/`. The zips move out of the repo later, at Chio's request. | Chio, 30 Dec 2026 | The zip carried no git history. Source commit `b3ebdcc` is taken from the Update Log and is unverified. |
| D-08 | OCR direction: two adapters behind `DocumentProcessor`: OpenAI vision/PDF input (default) and browser-side `pdf.js` + `tesseract.js` (free fallback). Vendor choice is still decided by evaluation (T3.8). | Proposed, 30 Dec 2026 | Free-tier limits (Vercel Hobby, Supabase Free) to be re-checked against current docs before building. |
| D-09 | Slice 1 technical choices: Next.js 16 App Router with `proxy.ts` (not `middleware`); Cache Components turned off (every screen is per-user); `apps/web` + `supabase/` live next to the unchanged legacy demo; database policy tests run on PGlite (real Postgres in WASM) with a small Supabase shim. | Kiro, 30 Dec 2026 (for Chio's review) | PGlite proves the SQL and RLS logic but is not Supabase. Run the migrations on the dev project and re-check before relying on them. CSP with nonces is not yet applied (the legacy demo had a CSP). |
| D-10 | Master-data rules (proposed, for Chio and Aina to confirm): BOM ratios are private to `bom.private` roles (Halal Executive, QA, R&D); a BOM approval needs `bom.approve` (Halal Executive) and a person other than the submitter; every ingredient on a BOM must be verified and not archived; an ingredient review binds to one specification version and any new version or identity change returns it to review; approved BOM versions are immutable (copy-and-edit). No halal eligibility rule is encoded. | Kiro, 30 Dec 2026 (proposed) | Derived from legacy `bom.private`, TSD 6.4 (requester vs approver) and 9.7 (approval bound to version). A one-person organization cannot approve its own BOM; revisit for small customers. |
| D-11 | Slice 3 choices (proposed): legacy stage names are kept (draft, preparing, in review, changes requested, rejected, approved for filing, filed) instead of the TSD 11.1 proposal, because G7 keeps the flows; any content or evidence change returns an in-review or approved application to preparing and bumps its version; approvals bind to that version; filing is a person's record with an unverified reference and never touches MERANTI's official status claims; legacy scheme codes map PR=SC01, PM=SC02, OEM=SC08 (OD-20, Aina to confirm); `no_self_approval` defaults to on per Ver 2.6; a dismissed task is not recreated for 7 days. | Kiro, 30 Dec 2026 (proposed) | A small organization with one Halal Executive cannot approve its own submission by default; the setting exists but has no UI yet. Scheme fields, declarations, training readiness and the renewal window are not built (listed in TRACEABILITY.csv). |
| D-12 | Slice 4 choices (proposed): the CAPA lifecycle follows TSD 11.3 and the Bible (root-cause review, plan approval, evidence review, effectiveness verification, authorised closure) and the three facts "work done, evidence accepted, effectiveness verified" are stored separately; legacy statuses map Open to confirmed or open, In progress to in_progress, In review to evidence_review, Closed to closed; separation of duties (proposer cannot decide, owner cannot accept their own evidence or verify effectiveness); only a Halal Executive closes, reopens or cancels; REOPENED is a transition back to in_progress with history; task thresholds are fixed (CAPA due soon = 7 days; training uses the organization's expiring-soon window). Premises roles: Restaurant HQ may verify training and review certificates and the premises PIC may manage certificates, because premises organizations have no Halal Executive or QA in the legacy seed. | Kiro, 30 Dec 2026 (proposed) | Confirm with Aina and Ryo. A one-person organization cannot satisfy separation of duties; decide whether a documented exception is allowed. Severity classes remain operational proposals, not official classes. |

## Open

| ID | Item | Owner | Blocks |
|---|---|---|---|
| O-01 | G7 / I5: Ryo confirms "recreate" means keep UI and flows, rebuild the code | Ryo | Release beyond preview |
| O-02 | S2 / I4: Chio's written acknowledgement of Supabase against the TSD's Django/AWS direction | Chio | Release beyond preview |
| O-03 | X5 / I8: written permission or confirmed terms of use for automating the real JAKIM / MYeHALAL portal | Ryo, Aina | T4.11 (real portal) |
| O-04 | I7: sanitised snapshots of the MYeHALAL application form | Aina | T4.4 (mock portal fidelity) |
| O-05 | OCR vendor selection after the evaluation report (OD-05, OD-06) | Ryo, Chio, Aina | Any real-document processing |
| O-06 | OD-11: PDPA and cross-border data position | Ryo, Chio | Any real customer data |
| O-07 | OD-22 / OD-23: first target segment and scheme rollout order | Ryo | Scheme depth |
| O-08 | I9 / I12: halal expert review of scheme rules, field mappings, full text of Circulars 3/2026 and 1/2026 | Aina | Any "validated" claim |
| O-09 | I3: OpenAI project key with spend limit and data-controls statement (dev only) | Chio | T2.1 |
| O-10 | I2: Supabase dev project, region (Singapore is tentative in ADR-006) | Chio | T0.4, Phase 1 |
| O-11 | Branch protection on `main` of this repo; the plan tier may not allow it | Chio | T0.4 |
| O-12 | Two-person release gate: production release needs both Ryo and Chio (TSD 14, ADR-012) | Ryo, Chio | Any merge to `main` of a release |

## Working rules recorded from the source documents
- No merge to `main` and no Production deployment without explicit approval for that release. An agent never approves or merges its own work.
- Agents write SQL migrations. A human runs them against the dev project (TSD 14.2).
- Synthetic data only until O-05 and O-06 are decided.
- All halal rules stay `VALIDATION REQUIRED` until Aina signs off.
- Implementation levels are reported per feature as L1 to L5. This work targets L4 for database and AI and never claims L5.
