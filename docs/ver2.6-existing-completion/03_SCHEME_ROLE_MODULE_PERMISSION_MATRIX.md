# 03 Scheme, role, module and permission matrix

Status: PROPOSED. Browser simulation, not server security.

## Action permissions

An action is allowed only inside the company of the active membership. `tests/v26.e2e.mjs`, group ROLES, compares this table with the program for 15 identities, 19 actions and 7 companies: 1995 decisions, 66 allowed, all others refused.

| Action | Meaning | Company | Halal Executive | QA | Procurement | R&D | Supplier QA | Supplier Sales |
|---|---|---|---|---|---|---|---|---|
| `org.edit` | Edit company setup | any | Yes | No | No | No | No | No |
| `import.stage` | Stage an import | any | Yes | Yes | Yes | No | No | No |
| `import.review` | Review staged data | buyer | Yes | Yes | No | No | No | No |
| `record.publish` | Publish verified records | buyer | Yes | No | No | No | No | No |
| `evidence.approve` | Approve evidence quality | any | Yes | Yes | No | No | Yes | No |
| `request.create` | Request supplier evidence | buyer | Yes | No | Yes | No | No | No |
| `grant.issue` | Grant evidence access | any | No | No | No | No | Yes | No |
| `bom.private` | Read the private BOM | buyer | Yes | Yes | No | Yes | No | No |
| `qa.verify` | QA verification | buyer | No | Yes | No | No | No | No |
| `he.approve` | Halal Executive approval | buyer | Yes | No | No | No | No | No |
| `connect.intake` | Simulated intake | buyer | Yes | Yes | No | No | No | No |
| `agent.use` | Agent projects | any | Yes | Yes | Yes | Yes | Yes | No |
| `relationship.invite` | Invite a buyer | any | No | No | No | No | Yes | Yes |
| `relationship.decide` | Accept or decline | any | Yes | No | Yes | No | No | No |
| `relationship.revoke` | Revoke a relationship | any | Yes | No | Yes | No | Yes | No |
| `cert.review` | Certificate review | any | Yes | Yes | No | No | No | No |
| `capa.update` | Change a CAPA | any | Yes | Yes | No | No | No | No |
| `history.import` | Import past applications | buyer | Yes | Yes | No | Yes | No | No |
| `connector.transfer` | Fill the mock form | buyer | Yes | No | No | No | No | No |

Distributor Operations, Distributor QA, OEM Factory QA, Brand Owner QA, Food Premises PIC, Restaurant HQ and Administrator have none of these 19 actions. They work through step rights:

| Step | Allowed |
|---|---|
| Prepare a premises application | Food Premises PIC (assigned facilities), Restaurant HQ |
| Approve a premises application | Restaurant HQ |
| Deliver evidence to a buyer | Distributor Operations |
| Prepare a manufacturer application | Halal Executive, QA, R&D |
| Approve a manufacturer application | QA, then Halal Executive (configurable) |
| Record a filing, simulated handoff | Halal Executive; Restaurant HQ for premises |
| Approval workflow, facilities, facility access, invitations | Halal Executive, Restaurant HQ or Administrator, inside their company |
| Any company action | Never the platform operator (Sachio) |

## Schemes and organization types

All nine schemes share the same application functions in Ver 2.6. There is **no** dedicated industry module.

| Organization type | Schemes | Create, edit, review, approve, simulated handoff | Tests |
|---|---|---|---|
| Manufacturer | SC01, SC03 to SC09 (SC02 selectable) | Yes | NINE, J6 |
| Food premises | SC02 | Yes | SCOPE, F-PREM-01, J6 |
| Supplier, distributor | none | No application; evidence exchange only | J6 (Connect only) |
| OEM, brand owner | SC08 is applied for by the manufacturer in the demo | Home and exchange only | IA-03 |

## The 40 capabilities of the Product Bible

| IDs | Area | State in Ver 2.6 |
|---|---|---|
| OS01 to OS04 | My work, company and premises, users and roles, scheme setup | Tested; facility access new; one scheme per facility |
| OS05 to OS07 | Application, renewal, certificate | Tested; renewal period and expired route new |
| OS08 to OS10 | Ingredients, suppliers, products and BOM | Tested; BOM correction new |
| OS11 to OS13 | Document intelligence, audit, CAPA | Tested; no OCR |
| OS14 to OS16 | Training, governance, risk and control | Tested; training details new; content needs an expert |
| OS17 to OS19 | Change, traceability, approval | Tested |
| OS20 to OS22 | Audit log, tasks, reporting | Tested; log is not tamper-proof |
| OS23, OS24 | Data onboarding, regulatory references | Tested; official register new |
| CN01 to CN10 | Network, exchange, change, impact, permissioned sharing | Tested, simulated |
| CN11 | OEM collaboration | Home and exchange only |
| CN12 | Network analytics | Present, no dedicated test |
| MA01 to MA04 | Retrieve, Renew, Apply, Sync | Tested, rules and simulated systems |

## Not covered

Not every combination of nine schemes, 13 roles and every screen was run. The full application path was run with the manufacturer and premises roles that own it. Real sign-in and server enforcement do not exist.
