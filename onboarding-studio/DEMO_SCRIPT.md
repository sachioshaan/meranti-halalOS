# DEMO_SCRIPT — a 5–10 minute first-run walkthrough, with failure cases

Before you start: open `https://meranti-demo.vercel.app/onboarding/` (enter the demo password if one is set) and press "Reset demo data" (top right) twice. The UI opens in English; Japanese is in the language menu.

> The guide bar at the top always shows where you are, the next step, open items, why you cannot continue and how to fix it. Use its "→" link to jump to the next screen.

| Time | Action (persona) | What to point out |
|---|---|---|
| 0:00 | Point at the red banner | DEMO / SYNTHETIC DATA / NO LIVE API / NOT CERTIFICATION DECISION. Fictional data only |
| 0:30 | **Aida (Org Admin)**: in UI-01 enter business category and contact, press Confirm; Confirm the facility too | Draft → Confirmed. You can leave and resume |
| 1:30 | UI-02: tick Local upload, "halal certificates" and "supplier register"; Save draft → Approve scope | Drive/Dropbox carry a SIMULATED label |
| 2:00 | **Ben (Procurement)**: UI-03 "Import built-in sample CSV" | An import job is created and you land on UI-04 |
| 2:15 | Press the same button again → **failure ①**: DUPLICATE_JOB | The same file cannot be imported twice |
| 2:30 | UI-04: check the column → field mapping and confirm | One row is classified into supplier / product / certificate / ingredient / BOM. Provenance is per column, e.g. `row 3 / "Cert No"` |
| 3:00 | UI-05 (needs correction): Edit the missing issuer on DEMO-IF-2202 (reason required); change SKU-XXX-999 to SKU-SMB-250 | Source row shown side by side; the correction is recorded in the provenance |
| 4:00 | **Chitra (QA)**: decide each issue in UI-05 | "Sdn Bhd" vs "Sdn. Bhd." is **not merged automatically**; QA chooses "Merge into the other record". The duplicated certificate row is merged. Expired DEMO-JAK-1002 can only be "kept as expired evidence" |
| 5:00 | Press "QA verify" on each record | Records with a blocking issue cannot be verified |
| 5:30 | UI-06: Relationship Mapping | "Unknown" means not enough BOM data, never "no impact" |
| 6:00 | UI-07 while still QA: the Publish button is disabled | **Failure ②**: role separation. A direct call is refused too (T29) |
| 6:15 | **Danial (HE)**: "HE approve all QA-verified" → "Publish" | Results per dependency group. The first task (expiry check) is created, but the organisation is **not yet activated** |
| 7:00 | Tick every certificate in the task → "Complete task" | First Value recorded, "Onboarding Activated" |
| 7:30 | **Failure ③** (optional): UI-03, import the "Palm Shortening RENEWAL" PDF sample → QA confirms the source and "Treat as new version" → HE approves and publishes | Certificate becomes v2, the old version stays in history, the Shortening approval goes back to "re-evaluation required" and a re-evaluation task is created |
| 8:30 | **Chitra (QA)**: UI-08, "Request reversal" on a supplier product | **Failure ④**: REVERSAL_BLOCKED lists the dependent certificate and ingredient and next steps; nothing is deleted |
| 9:00 | Switch to **Farid (Org B Admin)** | None of Org A's data is visible (tenant isolation) |
| 9:30 | UI-08 audit log "Verify hash chain: OK"; export certificates as CSV | The audit log only detects edits inside the browser. The CSV neutralises formula injection |

## More failure cases (if time allows)

- In UI-07 tick "Simulate a write failure in the next publish" and publish → the group is rolled back and the job becomes "partially published". Untick and publish again: the rest is published and no duplicates are created (T19).
- In UI-02 tick "Simulate a sync failure" and sync Drive → failed job → "Retry" in UI-08 (T30).
- In UI-03 import the "Supplier Letter with Embedded Instruction" PDF sample → the "approve and publish" sentence is not treated as an instruction; it is only flagged (SEC-04).
- Upload an `.xlsm`, or a text file renamed to `.xlsx` → refused as a type mismatch (SEC-02).
