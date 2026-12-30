# Onboarding Journey Specification (r11)

All three paths share the same steps. Only fictional data should be entered; a warning says so before registration and before document intake.

| # | Step | What the user does | Stored in |
|---|---|---|---|
| 1 | Account | Name + email. **No password.** Labelled as a simulated identity | `D.registration` |
| 2 | Verify | Enter the displayed code 246810 (labelled "simulated, not a security control") | `D.registration.verified` |
| 3 | Company | Organization name, first facility, primary scheme (9 families) | `D.registration` |
| 4 | Purpose | Existing compliance · First application · Supplier (Connect) → **workspace is created** | `D.tenancy` + `D.v02.orgs` |
| 5 | Import | Optional: six fictional company documents, own test files, sample rows | `D.registration.uploads`, `D.v02.migration` |
| 6 | Review | Entered values vs. document candidates, each with source and four separate states | — |
| 7 | Activate | Opens the dashboard with the first business action at the top | `D.v02.tasks` |

Save progress / Save & exit / Back / Do this later are available on every step; resume returns to the saved step with the same organization.

## Activation states

`Workspace Created` (step 4) → `Core Activated` (finish, or first action done) → `Connect Enabled` (supplier path, response prepared). `Setup In Progress`, `Data Migration In Progress / Complete` and `Advanced Workflows Ready` are defined in the model but not yet set automatically (see Known Issues). No activation state implies certification readiness.

## Path A — Existing halal compliance management (buyer)

Seeded at step 4: a fictional supplier certificate `HC-DEMO-EXP-001` that expired on 2026-11-30, in the new organization's documents, and task "Expired supplier certificate: review evidence and record a renewal action".

| First action step | Effect | Guard |
|---|---|---|
| 1. Review certificate evidence | Evidence review state → `Expired`; reviewer recorded | Member of the org |
| 2. Request renewal from supplier | Document → "Renewal requested (fictional) — awaiting new certificate"; task → "Action recorded — waiting for supplier" | Step 1 first |

The certificate is never marked valid. Compliance closure still requires a renewed certificate and the QA/HE workflow.

## Path B — First certification preparation (buyer)

Seeded: draft application with a readiness checklist (Company ✓, Facility ✓, Scheme & scope: Needs review, Ingredient list / Supplier certificates / Halal Committee appointment: Missing) and task "Prepare first application: confirm scheme and product scope".

| First action step | Effect |
|---|---|
| Confirm scheme and product scope | Checklist item → Complete; task → "Completed — preparation task only (no submission)" |

The remaining missing items stay visible as next steps.

## Path C — Supplier onboarding for MERANTI Connect

Seeded: task "Prepare your first supplier response".

| First action step | Effect | Guard |
|---|---|---|
| 1. Create product profile | Supplier product in the new organization | — |
| 2. Stage certificate evidence | `stagedEvidence` = "Staged — not shared" | Step 1 first |
| 3. Prepare response draft | "Prepared — sharing still needs a buyer request and an explicit grant"; activation → Connect Enabled | Step 2 first |

Nothing is shared with any buyer. A new supplier has no business relationship, so Connect requests/grants stay unavailable until one exists.

## Dashboard consistency

The first-action task lives in `D.v02.tasks` with the organization id, so the dashboard's "Pending internal tasks" and the first-action card read the same record. The old separate `localTasks` list is no longer written.

## Registering another organization

"Create a new demo account" on the welcome screen archives a finished registration (`D.tenancy.registrations`) and starts a fresh one. An unfinished registration is resumed instead.


---

## Ver.0.10.0 candidate (r14) update — 2026-12-07

Three paths now end in a recorded First Value (not an approval): renewal recorded (existing), scope confirmed + preparation tasks (new), evidence reviewed + response or buyer invitation (connect). Activation is three derived dimensions. See [ACTIVATION_STATE_MODEL](v0.10.0/ACTIVATION_STATE_MODEL.md), [ONBOARDING_TO_DASHBOARD_FLOW](v0.10.0/ONBOARDING_TO_DASHBOARD_FLOW.md), [DEMO_SCRIPTS](v0.10.0/DEMO_SCRIPTS.md).
