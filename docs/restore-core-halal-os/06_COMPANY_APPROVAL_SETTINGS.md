# 06 — Company approval settings

Screen: Organization & Settings → **Approval settings** (buyer organizations and administrators).

- Scope implemented: **application package** approval only. CAPA closure, document publication, impact assessment and IHCS/HAS documents are shown as "Not configurable yet — existing fixed rules apply".
- Editable by the org's **Administrator or Halal Executive**; read-only for everyone else (F-OS-03).
- Each step: name, roles (from the org's members), minimum approvals (quorum). Steps run in order; a step with several roles and quorum > 1 is a parallel sign-off that needs distinct roles.
- A submitted application snapshots the template (`round.template`), so later template edits do not change a review in progress.
- Seeded templates: BUY-A = QA review → Halal Executive approval; BUY-B = one parallel step (QA + HE, quorum 2); PREM-A = Restaurant HQ.
- Saves are audit-logged (`APPROVAL_TEMPLATE_SAVED`). Internal approval never waives an authority requirement and is not certification.
