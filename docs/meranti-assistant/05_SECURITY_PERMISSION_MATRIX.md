# 05 — Security and permission matrix

Every Assistant function re-checks: signed-in user, active organization, active membership (`mxMember`), role, that the session/job belongs to the active organization, workflow state and (for publication) review freshness. Buttons are hidden as a convenience only.

| Action | Allowed | Denied (tested) |
|---|---|---|
| Open Assistant | members of a buyer org | supplier/distributor/OEM/brand/premises orgs (SEC-003) |
| Start / prepare (Retrieve, Renew, Apply, Sync run) | HE, QA, R&D (preparer roles) | Procurement, other orgs, inactive membership (SEC-003) |
| Select historical record | own organization's records | another org's record (SEC-001, audited) |
| Resolve retrieval items, confirm review, mark comparison/field reviewed, resolve sync items, complete sync | QA, HE | Procurement (RET-004, SYN-005) |
| Stage rows | QA, HE (`import.review`) | others |
| Publish staged rows / historical application | HE (`record.publish`) | QA (SEC-002) |
| Publish after decisions changed | — | stale review refused (SEC-004) |
| Approve applications | existing company template only | Assistant has no approve function (REG-004) |
| Write master data (org, facility, BOM, products) | — | never from the Assistant; form preview refuses master-owned fields (APP-005) |
| Create / link impact assessments (renewal) | preparer roles (HE, QA, R&D) | other orgs (session isolation) |
| Verify impact assessment | Quality Assurance (finding, plan, evidence required) | HE, Procurement, other org (FIX-REN-04) |
| Close impact assessment | Halal Executive after QA verification | QA, before QA, other org (FIX-REN-04) |
| Run file handoff to Imports | QA, HE (`import.review`) | R&D sees an explanation only |
| External transfer | — | none possible; verified 0 external requests (SEC-005) |

Limitation: this is a browser-local demo. These checks prove the intended rules; they are **not** production-grade multi-tenant security.
