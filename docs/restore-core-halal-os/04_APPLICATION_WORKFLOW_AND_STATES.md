# 04 — Application workflow and states

```
Draft → Preparing → In internal review → Approved for filing → Filed (external)
                      ↘ Changes requested / Rejected → (edit) → In internal review
Approved for filing / In internal review --(any edit or evidence version change)--> Preparing + "Re-review required"
```

| Action | Who | Guard |
|---|---|---|
| Create (New/Renewal/Amendment) | HE, QA, R&D (+ premises/OEM/brand QA roles) of the owning org | member of the org; name; facility (inherited for Renewal/Amendment) |
| Edit / link products / link evidence | same | stage is Draft, Preparing, Changes requested, Rejected, In internal review or Approved for filing (the last two reset to Preparing with re-review) |
| Submit for internal review | same | **zero readiness blockers**; an approval template exists |
| Approve / Request changes / Reject | roles in the current step of the org's template | one decision per person per step; parallel steps need distinct roles up to quorum; comment required for changes/reject; version must be unchanged |
| Record external filing | HE of the org (Restaurant HQ for premises) | Approved for filing; no stale evidence; reference entered by the user → stored as **unverified** |
| Simulated MYeHALAL handoff | same | as above + no missing mapped fields; DEMO reference |
| Simulated e-Cert retrieval | same | only after Filed (external), separate explicit action |

Denied actions call `v02Fail` → toast + `DENIED` audit, no mutation. Tested in F-APP-01…08 and F-ROLE-01.
