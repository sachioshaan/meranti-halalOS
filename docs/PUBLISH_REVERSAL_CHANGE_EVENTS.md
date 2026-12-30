# Publish, Reversal and Change Event Specification

## Controlled publish (`v07Publish`)

Checks, in order; any failure returns a clear message and writes a `DENIED` audit event:

1. `mxCan('record.publish')`: active membership, Halal Executive, buyer organization.
2. Row belongs to the acting organization and is `Verified for import`.
3. Review signature equals the current values (stale review → row back to `Needs review`).
4. Not already published (`recordId` empty).
5. `v07Issue` re-run at publish time (mapping, duplicates, ownership, dates).
6. Type-specific dependency checks: BOM rows need a known buyer ingredient and an application owned by the buyer; duplicate BOM mapping is refused (never overwritten).

On success: target record created with `importJobId` + `sourceRowId`, row → `Published`, job counters updated, `IMPORT_PUBLISHED` audit event.

**Browser atomicity:** each publish handles one row; all checks run before any write, so a failure leaves no partial record (test C06). Production must wrap multi-record publishes in a database transaction.

## Reversal (`v07Rollback`)

* HE only, own organization, row must be `Published`.
* Ingredient referenced by a BOM → refused ("review dependent workflows first").
* Certificate/document → `Archived`; ingredient → `Archived`; BOM row removed and related Connect requests marked for reassessment (`v05MarkReassessment`).
* Linked tasks → "Cancelled — import rollback".
* The staged row, import job, review data and full audit trail are kept (`Rolled back`), so history is never erased.

## Change events and impact

| Trigger | Effect |
|---|---|
| Buyer BOM version change (`v04ChangeBOM`) | Related requests → `Mapping Review Required`; current impact → Superseded; reviews → "BOM superseded – re-review"; delivery is **not** redone if still valid |
| New supplier product version (`v02Revise`) | Earlier grants invalidated; new evidence/approval/grant/delivery cycle needed |
| Grant revoked / expired, relationship inactive | Delivery refused; prior receipts marked "Permission re-review" |
| Imported BOM withdrawn | Related requests marked for reassessment |
| Connector record deferred / corrected | Derived tasks and alerts recomputed (`recompute`) |

Reassessment (`v05Reassess`) requires current delivery, explicit mapping validation and the superseded previous impact; it creates a new impact cycle, then QA verification, then HE closure. Other buyers' records are never touched (test E08).

## Audit events

Every decision writes `{date, actor role, org, event, subject, description, ok}` to `D.v02.audit`, including denials. Examples: `ORGANIZATION_CREATED`, `FILE_REJECTED`, `FILE_STAGED`, `DOC_CLASSIFIED`, `IMPORT_ROW_VERIFIED`, `IMPORT_PUBLISHED`, `IMPORT_ROLLED_BACK`, `FIRST_ACTION_STEP`, `MOCK_SOURCE_DISCONNECTED`, `DENIED`.


---

## Ver.0.10.0 candidate (r14) update — 2026-12-07

Unchanged publish/rollback rules, now covered by DOM-01 (stale approval → Needs review; duplicate publish refused). New events: IMPORT_ROW_DEFERRED, FILE_DUPLICATE, RELATIONSHIP_INVITED/ACCEPTED/DECLINED/REVOKED, CERT_REVIEWED, POLICY_CHANGED, RENEWAL_STARTED, CAPA_UPDATED, PREP_TASKS_ASSIGNED, FIRST_VALUE_ACHIEVED, REMINDER_SIMULATED.
