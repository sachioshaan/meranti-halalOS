# Activation State Model — MER-003

Status: **IMPLEMENTED · TESTED** (ACT-01, ACT-02, ONB-06, ONB-07, SCN-A).

Activation is three independent dimensions, **derived** from authoritative records by `mxActivation(org)` (no second store). The legacy single string `q.activation` / `organization.onboardingStatus` is still written for compatibility and now ends at `Setup Ready`.

| Dimension | States (in order) | Derived from |
|---|---|---|
| Workspace | Not Started → Registration In Progress → Workspace Created → **Setup Ready** | `D.registration` (`email/name`, `workspaceCreated`, `done`) |
| Data migration | Not Started → Import In Progress → Review Required → Partially Published → Migration Complete | uploads in the registration; staged rows in `v07Model().drafts` for the org (Rolled back / Excluded ignored) |
| Business activation | Not Started → First Action Available → First Action In Progress → **First Value Achieved** | the org's `first-action` task (`steps`, `outcome`) |

Rules

1. `Setup Ready` ≠ `First Value Achieved`. Finishing onboarding sets only the workspace dimension.
2. First Value is recorded **once** per task by `mxRecordOutcome(task, what)`: `{what, at, actor, org, sourceTask}` plus audit event `FIRST_VALUE_ACHIEVED`. Repeating the step does not create a second outcome (ACT tests check the audit count stays 1).
3. First Value is a business milestone, **not** a compliance approval. The card and audit text say so.
4. Skipping import never blocks the workspace (ONB-07). Migration stays `Not Started`.

First Value per path

| Path | Steps | First Value outcome |
|---|---|---|
| Existing certificate holder | 1 review the expired certificate → 2 request renewal | Renewal request recorded against the expired certificate (document status changes; evidence is **not** marked verified) |
| New application | confirm scheme and scope | Scope confirmed **and** preparation tasks assigned for every `Missing` readiness item (`kind: 'prep'`, shown in My work). No submission |
| Connect supplier | 1 product profile → 2 stage evidence → 3 **review evidence** → 4 response draft (or invite a buyer) | Evidence reviewed and response prepared, nothing shared. A buyer invitation after review is also accepted as the outcome |

Dashboard: the "Getting started" panel shows the three bars, the scheme (marked VALIDATION REQUIRED), the first business action with owner and status, and blockers (no buyer relationship; rows waiting for review).
