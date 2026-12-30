# 09 · CEO decisions needed

| # | Decision | Options | PM recommendation | Current safe behaviour |
|---|---|---|---|---|
| D1 | Merge this candidate to main / Production | approve after Preview review · hold | Review Preview first, then approve | Not merged |
| D2 | Release name for the on-screen label | "Ver 2.0" · "Ver 2.1" · keep "Ver 2.x stabilization candidate" | Decide one name; it is a one-line change (`CR_RELEASE`) | Candidate label + "pending CEO approval" |
| D3 | Primary demo scenario | F&B manufacturing + shared core (deep) · deeper sector expansion | F&B + shared core | All nine schemes kept, F&B deepest |
| D4 | Assistant cross-product role/scope expansion | approve · keep buyer-only | Keep buyer-only until Product/Halal Ops define roles | Unchanged |
| D5 | Connector draft fill before *Approved for filing* | allow draft only · keep block | Keep block for now | Transfer blocked before approval |
| D6 | Permission matrix (proposed) incl. Procurement `request.create` | confirm · change | Confirm (it is what docs/PERMISSION_MATRIX.md says) | Implemented as documented |
| D7 | Official logo asset | supply Tanggam master + licence · keep placeholder | Supply master | Text placeholder |
| D8 | Release-gate enforcement (rulesets, required check) | authorize admin change · defer | Authorize after this PR's CI is green | Not enforced |
| D9 | Native BM + Halal expert review | commission · defer | Commission before customer-facing use in Malay | Draft Malay, labelled |
| D10 | Future OCR, real integrations, backend build (Track B phases) | approve phase P1 design work · defer | Approve P1 (facades + mock adapters) | Design only |

Remaining **demo** blockers: none known among automated P0 checks; human UAT, native review and cross-browser runs not done.
Remaining **Pilot** blockers: server-side identity, authorization and tenant isolation; evidence storage; append-only audit; CSP hardening; security review; regulatory validation.
