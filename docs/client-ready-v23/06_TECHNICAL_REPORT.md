# 06 Technical report

## Ownership

| Record | Owner | Written by | Shared through |
|---|---|---|---|
| Organization, membership | platform | onboarding, invitation | never copied |
| Facility | organization | facility register | no |
| Ingredient, BOM, product (own) | buyer (`privateTo` for own supplier products) | records page, reviewed import | no |
| Supplier product, certificate version | supplier | supplier page | grant for an exact version |
| Application, approved snapshot | buyer | Applications, Assistant | no |
| Request, grant, delivery | buyer, supplier, distributor by step | Connect | parties of the request |
| Change notice | supplier; each buyer owns its assessment | notice form | recipients only |
| Impact, CAPA, training, tasks, checklist | buyer | their pages | no |
| Audit | organization of the actor or record | every command | own rows |
| Scheme templates, references | platform, read only | code | everyone |

The buyer keeps seeing the last accepted version of a supplier product until a new version is delivered and accepted.

## Migration

`cfMigrate` is versioned (`cfScope = 1`), runs once and gives the same result when repeated. A facility without a known owner goes to `cfQuarantine` with the reason and is never assigned to the signed-in company. Rollback: the previous build ignores the added keys. Nothing is deleted.

## Overrides (same tool on both builds)

| | Production `8ea43ce` | Candidate |
|---|---|---|
| Overridden names | 69 | 79 |
| Re-definitions | 112 | 131 |
| Script units | 28 | 29 |
| Inline event handlers in templates | 325 | 375 |

Ver 2.3 made this debt larger. That was the price of leaving the working code in place. No module was extracted. Recommended order: authorization, approvals and state changes, import, Connect, interface shell; one per change, with the full suite each time. List: `npm run audit:overrides`.

## Guards

New commands check, inside the function: signed-in member, role, active company, target owner, state and input. The Ver 2.2 permission table is unchanged; no role received a new permission.

## CSP

`vercel.json` is unchanged. The candidate adds external files and no inline script block, but its templates still use inline handlers, so `script-src 'unsafe-inline'` cannot be removed yet. Next step: delegated events in the new layer first, then the older pages, then hashes.

## Gap register

| Gap | Effect | Needed |
|---|---|---|
| Data and guards live in the browser | A person with developer tools can change them | Server (08) |
| `main` unprotected | A push can bypass the checks | Admin action (11) |
| `unsafe-inline` | Weaker protection against injected script | Handler migration |
| Facility access rules | Everyone in a company sees all its facilities | CEO decision |
