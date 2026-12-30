# Organization and Permission Matrix (proposed)

Status: **PROPOSED** — Halal Operations and Product must approve the final matrix. Implemented as a browser simulation in `mxCan()`; it is not server-side security.

## Model

```
Demo identity (people / D.tenancy.users)
   └─ Organization membership (D.tenancy.memberships: userId, organizationId, role, status)
        └─ Authorized role
             └─ Allowed action (MX_MATRIX)
                  └─ Target organization (must be the membership's organization; some actions buyer-only)
```

Rules applied everywhere (`v02Act`, `v07Guard`, v095 `scopeGuard`, `v06AllowedTab`, first-action steps):

1. No identity → denied.
2. Platform Demo Operator (`sachio`, role "Administrator") → no business actions; setup view only.
3. Identity must hold an **active membership** in the acting organization. Selecting a company in the UI does not grant anything; the UI switches to a member identity instead (`mxActAs`).
4. The membership role must be allowed for the action.
5. Buyer-only actions require a buyer organization.

## Seed memberships

| Organization | Kind | Members |
|---|---|---|
| BUY-A Nusantara Foods | buyer | aina (HE), farah (QA), nora (Procurement), irfan (R&D), siti (Food Premises PIC), rahim (Restaurant HQ) |
| BUY-B Harbor Foods | buyer | hana (HE), zul (QA) — new personas so Buyer B is a separate team |
| SUP-A Evergreen Ingredients | supplier | hazim (Supplier QA), lia (Supplier Sales) |
| DIST-A Meridian Distribution | distributor | adil (Distributor Operations), danial (Distributor QA) |
| OEM-A / BRAND-A | oem / brand | maya / bela |
| New registration `ORG-…` | buyer or supplier | the registering `USR-…` only (HE for buyer paths, Supplier QA for the supplier path) |

## Action matrix (implemented)

| Action key | Meaning | Allowed roles | Org kind |
|---|---|---|---|
| `org.edit` | Edit organization setup | Organization Admin, Halal Executive | any |
| `import.stage` | Stage own-company import | HE, QA, Procurement, Organization Admin | any |
| `import.review` | Review extracted/staged data | HE, QA | buyer |
| `record.publish` | Publish verified records | HE | buyer |
| `evidence.approve` | Approve evidence quality | QA, HE, Supplier QA (own products) | any |
| `request.create` | Request supplier evidence | HE, Procurement | buyer |
| `grant.issue` | Grant supplier evidence access | Supplier QA | supplier |
| `bom.private` | Read buyer-private BOM / SKU | HE, QA, R&D | buyer |
| `qa.verify` | QA verification | QA | buyer |
| `he.approve` | HE-controlled approval | HE | buyer |
| `connect.intake` | Simulated connectors + consolidated review | HE, QA | buyer |
| `agent.use` | Agent Projects | HE, QA, Procurement, R&D, Org Admin, Supplier QA | any |

Workflow actions in `D.v02` additionally keep their original role lists (e.g. `v02Qa` = Quality Assurance, `v02Close` = Halal Executive, `v02Grant` = Supplier QA) and state gates; `v02Act` now also enforces membership, so the stricter of both applies.

## Comparison with the proposal in the correction prompt

| Action | Org Admin | HE | QA | Procurement | Supplier QA |
|---|---|---|---|---|---|
| Edit organization setup | Yes | Conditional → **Yes** | No | No | No |
| Stage own-company import | Conditional → **Yes** | Yes | Yes | Conditional → **Yes** | Conditional → **No** (supplier import not built) |
| Review extracted data | Conditional → **No** | Yes | Yes | Conditional → **No** | Conditional → **No** |
| Approve evidence quality | No | Conditional → **Yes** | Yes | No | Supplier-specific → **Yes, own products** |
| Publish verified records | Conditional → **No** | Yes | Conditional → **No** | No | Supplier-specific → **No** |
| Request supplier evidence | Conditional → **No** | Yes | Conditional → **No** | Yes | No |
| Grant supplier evidence access | No | No | Conditional → **No** | No | Conditional → **Yes, own products** |
| Review buyer-private BOM | No | Yes | Yes | Conditional → **No** | No |
| Complete HE-controlled approval | No | Yes | No | No | No |

Each "Conditional" was resolved to the stricter option for the demo. **CEO / Halal Operations decision needed** on each conditional cell before production design.

## Production note

Production must enforce the same model on the server for every read, write, search, export and file download, scoped by organization in the database (row-level security or equivalent). See the threat model.


---

## Ver.0.10.0 candidate (r14) update — 2026-12-07

New action keys (r14):

| Action key | Meaning | Allowed roles | Org kind |
|---|---|---|---|
| `relationship.invite` | Invite a buyer to a business relationship | Supplier QA, Supplier Sales | supplier (checked in `mxInvite`) |
| `relationship.decide` | Accept or decline an invitation | Halal Executive, Procurement | the invited buyer |
| `relationship.revoke` | Revoke an active relationship | Halal Executive, Procurement, Supplier QA | a party to it |
| `cert.review` | Record a certificate evidence review; change the expiring-soon window | Halal Executive, Quality Assurance | buyer (own rows) |
| `capa.update` | Set CAPA severity, assignee, due date | Quality Assurance, Halal Executive | buyer |

Accepting an invitation never creates a grant. Tested by INV-01, INV-02, CERT-05, CAPA-01.
