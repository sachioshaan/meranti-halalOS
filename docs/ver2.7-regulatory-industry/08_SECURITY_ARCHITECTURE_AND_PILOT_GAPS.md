# 08 Security, architecture and Pilot gaps

Design only (Track C). Nothing was installed, bought, configured or connected.

## State of this candidate

| Topic | State |
|---|---|
| Permission checks | One function, `RG.can`, for list, view, edit, every step, link and export. Unknown company, role, type or action is refused |
| Where they run | In the browser. A person with developer tools can change the data. This is a demo control, not security |
| Content security policy | `vercel.json` unchanged. `unsafe-inline` is still needed by the older pages |
| Outside requests | None in any test. The new files contain no network call. Links to `www.halal.gov.my` open only on a click |
| Public files | No price, plan or competitor text; checked by the gate test and SAFE |
| Overrides | 116 overridden names, 198 re-definitions, 38 script units. The debt grew again |

## Design topics

The instruction gives the numbers C001 to C015 and eleven topics. The split below is PROPOSED.

| ID | Topic | Design | Now | Gap before a Pilot |
|---|---|---|---|---|
| C001 | Sign-in and MFA | Managed identity provider, MFA for approvers, short sessions | Demo persona | Provider, policy (CEO) |
| C002 | Membership and invitations | Membership per company with role, facilities and state; invitation that expires | In browser data | Server table |
| C003 | Authorization | The matrix in 03 becomes server policy; each command checks role, company, facility, state and version | `RG.can` | Port and test on the server |
| C004 | Separation | `org_id` on every row, row-level security, separate grant table for brands and clients | Filter in code | Database |
| C005 | Schema | `record`, `record_version`, `record_ref`, `evidence`, `decision`, `grant`, `requirement`, `requirement_version`; typed values checked by the type definition | One JSON store | Migrations |
| C006 | Transactions | One transaction per command, idempotency key, expected version | Version check in the browser | Server |
| C007 | Documents | Encrypted private storage, links that expire, quarantine, scan, separate parser, source and hash | References only | Storage and scanner |
| C008 | Audit log | Append-only, chained hashes, export to separate storage | Editable in the browser | Server log |
| C009 | Incidents and monitoring | Alerts on refused access and errors, named contact, exercise | None | Plan and owner |
| C010 | Keys and backup | Managed keys with rotation, daily backup, restore test before the Pilot | None | Service and test |
| C011 | AI retrieval | Search only in what the person may see; no training on customer data; text in documents is never an instruction; a person decides | Rules, no AI | Provider terms, evaluation set |
| C012 | Official systems | Only an official, written interface. None is known to MERANTI today, so the handoff stays manual or simulated | Simulation | Contact with the authority |
| C013 | Privacy | Data inventory, purpose, retention and deletion, PDPA review by a lawyer. No claim of compliance | Fictional data only | Legal review |
| C014 | Release | Separate Pilot environment, protected branch, a second reviewer, checks before release, way back | PR and four checks required on `main` | Environment, second person |
| C015 | From demo to server | The type definitions in `public/regulatory/types-*.js` are the source for schema and policy. Only synthetic data is moved, and demo records are never presented as real | Definitions exist | Export tool |

```mermaid
flowchart TD
  C001 --> C002 --> C003 --> C004
  C005 --> C004
  C005 --> C006 --> C008
  C003 --> C007
  C004 --> C007
  C004 --> C011
  C010 --> C014
  C008 --> C009 --> C014
  C013 --> C014
  C015 --> C005
  C014 --> Pilot
```

**Order:** 1. C001 to C006 and C008. 2. C007, C010, C013. 3. C009, C014, C015. 4. C011, C012.

**Older layers.** Move one area at a time out of the overrides: records (already declared as data), then applications, then Connect, then the shell. After each step the full test run must pass before the old layer is removed.

**Older deployments.** Vercel keeps earlier deployments under their own links. Recommended setting for the administrator: Project, Settings, Deployment Protection, Vercel Authentication, "All Deployments" except the Production domain. Nothing was changed or deleted.

**Real customer data: NO GO** until steps 1 to 3 are built and reviewed.
