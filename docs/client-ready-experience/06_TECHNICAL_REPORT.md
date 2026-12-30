# 06 Technical report (PM-205 data, PM-212 Track B delta)

## Layer
`public/client-ready/cx.js` + `cx.css`, loaded after `cr.js` and before `meranti-init` as same-origin files (no new inline
script, CSP unchanged). It reassigns 14 globals: `v02` (migration hook), `checklists`, `committee`, `users`, `reports`,
`rsLegacyNote`, `asHome`, `v06Navigate`, `rsDetail`, `render`, `v02studio` (+ `screens.v02studio`), `hdiMatchView`,
`mxDashboard`, `mxRequestDetail`. Total override inventory: R2 counted 44 inline names / 72 reassignments + 9 in HDI/connector
+ 14 in cr.js; Ver 2.2 adds 14. This is more layering, not less (CR-D09 stays open); each wrapper only projects existing
results except the four PM-205 replacements, which change where data is read and written.

## PM-205 scoped data
- **Checklist answers**: previously one global `D.reviews['check-N']` shared by every organization (an answer by Harbor
  showed for Nusantara). Now `v02().cxChecklist[org]['check-N'] = {value, by, role, at}`; writes need an active membership
  of the active organization and never the PLATFORM context; each write is audited with the organization.
- **Migration** `cxMigrate` (schema flag `cxScope: 1`): copies the legacy answers once to `BUY-A`, the organization that
  already owns the Ver 0.7.2 records (`RS_LEGACY_ORG`, decided in Restore Core Package D). Other organizations start
  empty. The original `D.reviews` values are not deleted (recovery snapshot). A migration record is kept in
  `v02().cxMigrations`. Idempotent: DATA-03 runs it twice plus reload → one record, same answers, same organization and
  application counts.
- **Committee / Users & roles**: were built from all 15 `people` across companies; now active memberships of the active
  organization only.
- **Reports CSV**: exported raw legacy arrays (`D.applications`, `D.ingredients`, `D.capas`, `D.auditLog`) to any
  organization; now exports the active organization's canonical applications, ingredients, CAPAs and audit events, and
  refuses non-members (operator included). The legacy Activity log export in `history()` was not changed.
- **Kept shared, read-only**: the checklist item template, regulatory reference scenarios, IHCS/HAS draft templates.

Not done: facility-level (rather than organization-level) checklist scope; DATA-04/05/06 as new tests; a transactional
write path (browser localStorage is not a transaction or a tamper-proof audit).

## Track B delta (no backend work)
The existing design in `docs/client-ready-demo/06_TRACK_B_BACKEND_DESIGN.md` stands. Additions from this sprint:
1. Organization-scoped operational answers (`checklist_answer(org_id, item_key, value, actor, at)`) separate from the
   shared template (`checklist_item`), with server-side tenant policy (RLS or equivalent) on read, write and export.
2. Exports must be a server query under the same tenant policy as the screen, never a client dump.
3. Migration contract: schema-versioned, idempotent, keeps the source snapshot, records owner rule and count.
Pilot blockers unchanged: server authentication/authorization and tenant separation, transactional data and durable
audit, safe document handling, privacy/security/regulatory review, backup/restore and incident process. Real-data
Pilot: **NO GO**. Branch protection: still unverified (no admin access from this session).
