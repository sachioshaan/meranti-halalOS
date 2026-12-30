# Task and Alert Rules — MER-006, MER-007 (with migration notes)

Status: **IMPLEMENTED · TESTED** (TASK-01…07, UX-03 regression). Reminders are **SIMULATED** (recorded in the audit log, nothing is sent).

## 1. Work items — `mxWorkItems()`

Computed on render from authoritative records for the acting organization only (non-members get an empty list, AUTH-04). Each item: `id` (stable, prefixed by source), `kind`, title, reason, severity, due, `dueIn`, `overdue`, `blocks`, `impactType`, owner role and org, `actionable`, `state` (action / waiting / progress / done), next action, completion condition, related record, open target, follow-up.

| Kind | Source record | Owner | Severity |
|---|---|---|---|
| first | onboarding first-action task | HE (buyer) / Supplier QA | from task |
| request | Connect request visible to the org | role responsible for the current state (`mxResponsible`) | high for Grant Revoked, Mapping Review Required, QA Verified; else medium |
| derived | v095 tasks from verified connected-source records (HE/QA only) | HE | from task |
| cert | certificate rows needing attention | HE / QA / Procurement (buyer), Supplier QA (own) | expired or invalid: critical if linked to SKUs/applications else high; expiring: medium; not reviewed: low |
| invitation | pending relationship invitation | buyer HE / Procurement | medium |
| prep | preparation tasks from the new-application path | HE | medium |

Idempotent: ids are derived from the source record, so re-importing or re-rendering never duplicates an item (TASK-02).

## 2. Ranking — `mxRankWork()`

Deterministic sort key: bucket, severity, due date (none last), id.
Buckets: 0 critical blocker · 1 overdue · 2 high severity or due within 7 days · 3 actionable high · 4 has a due date · 5 other. The same input in any order gives the same output (TASK-06).
"Today's priority" = first item that is `action` and actionable by the current user. Otherwise: "No action needed right now", with a hint when work waits for others.

## 3. Dashboard (MER-007)

Order: Today's priority (title, priority, due, owner, related record, why, next action, done-when, **Start task** opening the exact record) → Getting started (activation) → first business action → My work (Action required / Waiting for others with simulated reminder / In progress / Completed; "View all") → Important alerts → Operational overview KPIs → Quick actions → Ask MERANTI.

Alerts appear only when the count is non-zero and come from data: expired certificates, expiring certificates, missing evidence (v095 alerts), unmapped ingredients, open CAPA, incomplete application readiness, requested documents not received, pending approvals. Each opens the matching filtered view.

KPI ↔ list parity: "Certificates requiring attention" uses `mxCertFilter(..., 'attention')`, the same function the certificate page filter uses (TASK-07). Certificate counts and affected-SKU counts are separate numbers.

The legacy "Full workspace overview" (r12 collapsed panel) was removed; activity history is one click away (Quick actions → Activity history).

## 4. Migration notes

* No destructive migration. All new fields are optional and read with defaults; previously saved browser data loads unchanged (DOM-02).
* `q.activation` / `onboardingStatus` stop at `Setup Ready` instead of the former `Core Activated` / `Connect Enabled`. Old saved values remain readable; the dashboard shows the derived dimensions instead.
* `mxValidity()` is kept for callers but now returns the date dimension only, with the new labels.
