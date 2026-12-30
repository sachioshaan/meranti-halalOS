# Change Log — r11 engineering corrections

Base: `main` @ `d927d36`. Visual styling is unchanged except for small warning/status elements that reuse existing colours.

## New module: `meranti-core` (top of `public/index.html`)

| Function | Purpose |
|---|---|
| `mxT()` | Tenancy store `D.tenancy` (organizations, facilities, users, memberships, archived registrations); seeds persona memberships; restores registered users after reload |
| `mxProvision(q)` | Creates a new `ORG-…`, `FAC-…`, `USR-…` and membership for a registration |
| `mxCan(action, org, user)` | Single authorization decision: identity → membership → role → action → organization |
| `mxMember`, `mxMemberOrgs`, `mxHomeOrg`, `mxActAs` | Membership lookups; identity switch when the acting company changes |
| `mxBuyerOrgs`, `mxSupplierOrgs`, `mxIsBuyer`, `mxIsSupplier`, `mxOrgKind` | Replace 31 hard-coded `['BUY-A','BUY-B']` lists and supplier literals |
| `mxClassify`, `MX_DOC_TYPES`, `mxSetClassification` | 15 document categories; reviewer can change the type |
| `mxCheckFile`, `MX_FILE` | File intake: type whitelist, MIME vs extension, magic bytes, 5 MB, 10 files/session, 600-char excerpt |
| `mxValidDate` | Real calendar-date validation |
| `mxRowStates` | Separate extraction / data review / evidence review / publish states |
| `mxFirstActionSeed`, `mxFirstStep`, `mxFirstActionCard` | First business action per starting path, stored in `D.v02.tasks` |
| `mxSyntheticWarning`, `mxStartRegistration`, `mxWelcomeExtras` | Public-demo warning; registering another organization |
| `MX_BUILD`, `mxLoadBuild`, `mxBuildPanel` | Separate product/onboarding/commit/environment/build fields |

## Modified functions (edited in place, no new wrappers)

| Function | Change |
|---|---|
| `r08Provision` | Rewritten: new organization per registration; no seed data deleted or renamed |
| `v02Act` | Denies any action when the identity is not a member of the acting organization |
| `v02Active`, `v02Role`, studio role selector | Changing company switches to a member identity; role picker resolves to a member of the current company |
| `v06HomeOrg` (+ r08 override) | Home organization from membership |
| `v06AllowedTab` | Non-members see no business tabs; supplier/distributor tabs by organization kind |
| `v03VisibleRequest` (both), `v04RecordsView`, `v05Home`, request/extract buttons, `v02Deliver` | Supplier checks by organization kind and product owner instead of `'SUP-A'` |
| `v07RoleAllowed` | Uses `mxCan('import.review')` |
| `v07Issue` | Real calendar dates |
| `v07Approve` / `v07Edit` / `v07Publish` | Review signature; edits reset review; stale review rejected at publish; duplicate publish refused; publish via `mxCan('record.publish')` |
| `r08Flow` step 1–2, `r08Next` | No password; verification labelled as simulated; warning before registration |
| `r08Finish`, `r071Resume`, `login` override, render override | Use the registered user id instead of `new-registrant`; old floating "orientation" card removed |
| `r09UploadFiles` | Rewritten with `mxCheckFile`; OCR off; provenance fields; classification |
| `r09Documents`, `r09Rows` | Warning, limits text, editable type, provenance, four-state chips |
| `r09LoadScript` | No longer loads third-party scripts |
| v095 `buyer()` | `mxCan('connect.intake')` |
| `v095Connect` / `v095Disconnect` | "Simulated connection" label and record count; disconnect keeps verified records and history; reconnect does not duplicate |
| v095 `r09UseDocument` | Only certificate-type documents can be staged; unknown requires classification |
| v095 fixtures | Provenance fields and classification |
| `resetDemo` | Also removes registered users from the persona list |
| v02 studio header | "Reset all demo data" button; build panel |
| block 1 tail | Removed premature top-level `render()` (reload crash) |

## Other files

| File | Change |
|---|---|
| `middleware.js` | `GET /__build` (authenticated only): commit, environment, deployment id |
| `vercel.json` | CSP (`script-src 'self' 'unsafe-inline'`, `connect-src 'self'`, `frame-ancestors 'none'`, …), `nosniff`, `Referrer-Policy`, `Permissions-Policy`, `X-Frame-Options` |
| `tests/demo.e2e.mjs` | 76 browser checks (groups A–F, unit, regression) |
| `tests/middleware.test.mjs` | Password gate + build endpoint (moved from `restore-095/`) |
| `tests/serve.mjs` | Local server applying `vercel.json` headers |
| `restore-095/` | Removed (superseded by `tests/`; history in git) |
| `docs/` | Audit, matrices, specifications, threat model, gap register, report |


---

## Ver.0.10.0 candidate (r14) update — 2026-12-07

r14 (Ver.0.10.0 candidate): see commits on `claude/v0-10-0-1796634788` (MER-001 … MER-020) and [IMPLEMENTATION_REPORT](v0.10.0/IMPLEMENTATION_REPORT.md).
