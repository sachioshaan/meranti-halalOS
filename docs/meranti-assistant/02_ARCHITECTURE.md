# 02 — Assistant architecture and canonical data ownership

## Placement
One new entry, **AI Assistant → MERANTI Assistant** (tab `assistant`), placed first in the existing AI Assistant group. "AI Assistant projects" and the contextual "Ask MERANTI" panels are unchanged. Available to members of manufacturer (buyer) organizations; other organization types do not see it (see gap register).

Code: `<script id="meranti-assistant">` + `<style id="meranti-assistant-styles">`, inserted before the Modern Light layer so the existing shell and design system wrap it. No other layer was modified.

## Data ownership (no competing masters)
| Entity | Owner (unchanged) | How the Assistant writes |
|---|---|---|
| Organization | `D.v02.orgs` / `D.tenancy` | never (read only; differences shown as remarks) |
| Facility | facility register `D.v02.rsFacilities` | never (user is sent to Organization & Settings → Facilities) |
| User / membership | `D.tenancy.memberships` | never |
| Application | `D.v02.applications` | creates Draft (Apply, Renew) or historical Filed record (Retrieve) with the same shape as Application Management, plus `provenance` |
| Product / SKU, BOM | `D.v02.bom` | never |
| Ingredient, certificate document | `D.v02.ingredients`, `D.v02.documents` | only via `v07Stage` → Review Inbox → `v07Publish` |
| Review / approval | application `round` + `approvalTemplates` | never; Assistant only links to the existing review tab |
| Task | `D.v02.tasks` | adds `assistant-renewal` / `assistant-sync` tasks with deterministic ids, `due:''` (no invented deadlines) |
| Audit | `v02Audit`, application `history`, `integrationEvents` | `ASSISTANT_*` events |

## Assistant workflow records — `D.v02.assistant`
```json
{ "sessions": [{ "id": "AST-0001", "kind": "retrieve|renew|apply|sync", "org": "BUY-A", "user": "aina", "status": "In progress|Completed|Cancelled",
                 "step": 4, "data": { "source": "mye", "ref": "DEMO-MYE-HIST-2023-0412", "items": [], "review": {"by":"aina","sig":"…"}, "jobId": "IMPORT-15", "appId": "APP-2501" }, "log": [] }],
  "jobs": [{ "id": "SYNC-0001", "org": "BUY-A", "system": "mye|myhi|ecert", "scope": "Applications", "actor": "aina", "at": "…", "items": [], "versions": {"SP-101": 2}, "completed": null }],
  "seq": 3 }
```
Schema migration: none required for existing data; `asStore()` creates the object on first use. Existing persisted records are untouched.

## State labels kept distinct
Retrieved (source value) → Suggested (match/decision) → Validated (readiness rules) → Human-reviewed (QA/HE review) → Internally approved (company template) → Published (Review Inbox publish / HE application publish) → Official certification status (never set by MERANTI).
