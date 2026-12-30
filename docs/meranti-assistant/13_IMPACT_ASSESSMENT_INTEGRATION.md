# 13 — Renew ↔ impact assessment integration (P0-03)

Existing Core Halal OS store reused: `D.v02.impacts` (the same records Audit & CAPA and the dashboard count). Connect impact reviews are untouched; renewal-origin records carry `origin:'renewal'` and `requestId:null`, `source:null` (so supplier-revision and BOM-change hooks that key on Connect requests do not touch them).

## Routing rule (rule-based, VALIDATION REQUIRED)
A comparison row is routed when: Suppliers = Modified, BOM / formulation = Modified, or a facility row = Requires reassessment. Other changes (expired evidence, removed SKU, training) keep producing tasks only. Whether formal reassessment or recertification is needed is a Halal Expert decision; the rule text is shown on every record.

## Record
`id IMPACT-n · origin · buyer · changeKey (baseline|area|item|current value) · area/item/previous/current/change/reason · sourceProduct · ingredients · skus · apps · baselineApp · renewalApp · sessionId · status · qa{by,at,finding,plan,evidence} · closed{by,at} · history · rule`
Affected SKUs come from the current BOM and, for supplier changes, from the baseline's source BOM snapshot.

## Transitions
1. Renewal draft created → for each routed row: reuse a record with the same `changeKey` (any non-superseded status) **or** an open Connect impact for the same supplier product covering the same SKUs; otherwise create `QA Review Pending`. Audit `IMPACT_ASSESSMENT_CREATED`. Draft gets `impactIds`; history `IMPACT_LINKED`. Idempotent ("Create / link impact assessments" re-runs safely).
2. `QA Review Pending` → `QA Verified`: Quality Assurance only, finding + action plan + evidence required; a `reviews` entry is written (`impactId`). Audit `IMPACT_QA_VERIFIED`.
3. `QA Verified` → `Closed`: Halal Executive only. Audit `IMPACT_CLOSED_INTERNAL` ("not a certification decision").
4. Readiness item "Linked impact assessments closed" stays open until every linked record is `Closed`; `rsSubmitReview` therefore refuses internal review. The company approval template then applies unchanged.

Refused (tested): HE closing before QA or acting as QA, Procurement, another organization, QA without finding/plan/evidence, QA closing. The baseline application is never modified. Screens: Renew → "Impact assessments" table with status and **Open impact assessment** → Halal Operations → Audit & CAPA, card focused.
