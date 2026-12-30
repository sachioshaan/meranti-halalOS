# PRODUCT_ARCHITECTURE_CURRENT_STATE — MERANTI demo after M309

Status: PROPOSED (Preview candidate, CEO approval pending). Synthetic data only. Halal OS and MERANTI Connect are one product.

## 1. Navigation tree (implemented)

```
Home                      My dashboard · Shared tasks & approvals · Notifications & activity
Halal Operations          Applications* · Ingredients & products · Documents & certificates · Renewals ·
                          Audit & CAPA* · Training · SKU impact & mapping* · Internal QA & HE approvals*
MERANTI Connect           Evidence requests (+ supplier: Evidence review · Sharing permissions · Direct delivery)
Data Management           Imports · Review Inbox · Connected sources · Import History   (import.review / connect.intake)
AI Assistant              AI Assistant projects (agent.use, manufacturer only)
Organization & Settings   Company, facilities & partners
Demo tools (separate)     Scenario tests · Pilot & Value Lab
```
`*` = Halal Executive / QA / R&D only. Every tab not in the acting persona's tree is denied (deny by default).

## 2. Current-to-target module mapping

| Before (309541e) | After (M309) | Change |
|---|---|---|
| Home › My tasks & approvals | Home › Shared tasks & approvals | renamed (one shared projection) |
| Connect › SKU impact & mapping | Halal Operations › SKU impact & mapping | moved (internal impact belongs to Halal OS) |
| Connect › QA & HE review | Halal Operations › Internal QA & HE approvals | moved |
| Data & Intelligence › Data onboarding | Data Management › Imports | renamed group/tab |
| — | Data Management › Review Inbox | new (all staged rows waiting for a person) |
| Data & Intelligence › Connected sources | Data Management › Connected sources | regrouped |
| — | Data Management › Import History | new (jobs, row counts, import audit trail) |
| Data & Intelligence › AI Assistant | AI Assistant (own group) | regrouped |
| Organization | Organization & Settings | renamed |
| Supplier workspace group | Halal Operations (supplier's own records) | renamed |
| Onboarding: 7-step bar + Studio sub-steps | One five-stage progress model | M309-08 |
| `/onboarding/` standalone | unchanged, unlinked | CTO decision in CTO_TECHNICAL_AUDIT §8 |

All previous destinations are preserved; legacy screens remain reachable only through the existing legacy-to-tab mapping.

## 3. Organization type × module matrix

| Module | Manufacturer (BUY-A/B) | Supplier (SUP-A) | Distributor (DIST-A) | OEM (OEM-A) | Brand Owner (BRAND-A) | Food Premises (PREM-A) |
|---|---|---|---|---|---|---|
| Home | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ |
| Halal Operations | full | certificates, source evidence, renewals | source catalog, renewals | NOT IMPLEMENTED | NOT IMPLEMENTED | NOT IMPLEMENTED (outlet ops) |
| MERANTI Connect | evidence requests | customer requests, evidence review, grants, delivery | partner requests, delivery | brand owner requests | manufacturer requests | supplier requests |
| Data Management | ✓ (HE/QA) | — | — | — | — | — |
| AI Assistant | ✓ | — | — | — | — | — |
| Organization & Settings | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ |

OEM, Brand Owner and Food Premises have their own navigation and organization, but their operational modules are
NOT IMPLEMENTED in this release (accurately shown as Connect + settings only). Food Premises outlet operations is a CEO decision item.

## 4. Role × action matrix (`MX_MATRIX`, deny by default)

| Action | Allowed membership roles | Org restriction |
|---|---|---|
| org.edit | Organization Admin, Halal Executive | — |
| import.stage | HE, QA, Procurement, Organization Admin | — |
| import.review | HE, QA | manufacturer |
| record.publish | HE | manufacturer |
| evidence.approve | QA, HE, Supplier QA | — |
| request.create | HE, Procurement | manufacturer |
| grant.issue | Supplier QA | — |
| bom.private / qa.verify / he.approve | HE·QA·R&D / QA / HE | manufacturer |
| connect.intake | HE, QA | manufacturer |
| agent.use | HE, QA, Procurement, R&D, Org Admin, Supplier QA | — |
| relationship.invite / decide / revoke | Supplier QA·Sales / HE·Procurement / HE·Procurement·Supplier QA | — |
| cert.review, capa.update | HE, QA | — |
Unknown, malformed or missing actions, unknown organizations, non-members and the Platform Demo Operator are denied.

## 5. Five-stage onboarding specification

| Stage | Registration steps | Content |
|---|---|---|
| 1 Account & organization | 0–2 | account, email verification (simulated), company & facility |
| 2 Starting goal | 3 | existing certificates / new application / Connect-first |
| 3 Data & setup | 4–5 | Discover sources, import & classify; review, relate & controlled publish (Halal Executive) |
| 4 First business action | 6 | certificate expiry check if ≥1 qualifying certificate; otherwise add/import certificate, request evidence, or prepare an application |
| 5 Enter workspace | after 6 | activation states: workspace created, setup ready, migration in progress, first action available, first value achieved, migration complete |

## 6. Data Management and import flow

```
Imports (CSV / paste / sample / Studio discovery)
  → v07Stage: job + rows (status Needs review, issues computed)        [import.stage / import.review]
  → Review Inbox: Verify (QA or HE, no issues) or Exclude                [import.review]
  → Publish (HE only, review signature must still match)                 [record.publish]
  → Rollback / archive (HE; blocked if referenced by BOM)
  → Import History: jobs, counts per state, IMPORT_* audit trail
Shared task: "Review N imported record(s)" / "Publish N verified record(s)" → opens Review Inbox.
```

## 7. Halal OS / Connect responsibility matrix

| Halal OS owns | Connect owns | Shared |
|---|---|---|
| products, ingredients, BOM/SKU, applications, renewals, audit & CAPA, training, impact assessment, QA/HE internal approvals | relationships, evidence requests, grants (sharing permissions), delivery, change notifications | documents/certificates (one document domain), tasks projection, audit |

## 8. Business entity ownership map

| Entity | Owner org field | Created by | Visible to |
|---|---|---|---|
| Ingredient, BOM, Application | `buyer` | manufacturer | owner org only |
| Supplier product / source document | `org` | supplier | supplier; buyers via active Grant |
| Request | `buyer` + `supplier` | manufacturer | both parties |
| Grant | `supplier` → `buyer` | Supplier QA | both parties |
| Import job / row | `org` | importer | owner org (HE/QA) |
| Membership | `organizationId` | registration / seed | the member |

## 9. Shared task and workflow mapping (`mxWorkItems` projection)

| Prefix | Source | Owner | Opens |
|---|---|---|---|
| FIRST: | onboarding first task | HE / Supplier QA | first action |
| REQ: | Connect request state | responsible party per state | request detail |
| V095: | connected-source derived tasks | HE | source record |
| CERT: | certificate validity | HE/QA/Procurement or Supplier QA | certificate |
| INV: | relationship invitations | decider | relationships |
| PREP: | application preparation | HE | application |
| DATA: (new) | staged import rows | QA/HE (review), HE (publish) | Review Inbox |

## 10. Product acceptance checklist (Definition of Done §18)

| # | Criterion | Status | Evidence |
|---|---|---|---|
| 1 | Clear, consistent navigation | IMPLEMENTED | IA-01, IA-04, UX-01 |
| 2 | Onboarding is the initial journey | IMPLEMENTED | ST-00…16 |
| 3 | Data Management after onboarding | IMPLEMENTED | DATA-01…04 |
| 4/5 | Halal OS vs Connect ownership | IMPLEMENTED (nav), PARTIAL (code still one store) | IA-02, §7 |
| 6 | Impact & QA/HE under Halal Operations | IMPLEMENTED | IA-02 |
| 7 | Relationships/requests/grants/delivery in Connect | IMPLEMENTED | IA-03 |
| 8 | One authoritative task source | IMPLEMENTED (projection) | FLOW-01 |
| 9 | Org-type product structure | PARTIAL (OEM/Brand/Premises ops not implemented) | IA-03, §3 |
| 10/11/12 | Existing features and workflows work; tests pass | TESTED | FINAL_REPORT_JA |
| 13 | Incomplete org functionality identified | IMPLEMENTED | §3 |
| 14 | No unapproved Brand/Creative changes | IMPLEMENTED (no new logo/slogan; tokens unchanged) | docs/design |
| 15 | Test evidence + Preview URL | see PR | FINAL_REPORT_JA |

## 11. Known limitations and deferred work
- Browser-only simulation: no server authz, tenancy, file storage or append-only audit (production blockers).
- OEM / Brand Owner / Food Premises operational modules NOT IMPLEMENTED.
- Malay (BM) text not reviewed by a native speaker (VALIDATION REQUIRED). New M309 navigation labels have machine-drafted BM strings; screen body text of the new Review Inbox / Import History falls back to English in BM.
- Scheme applicability/required documents VALIDATION REQUIRED against official manuals.
- Usability KPIs not measured.

## 12. CEO decisions required
1. Approve the canonical navigation and the moves of Impact / QA & HE approvals into Halal Operations.
2. Scope of Food Premises (and OEM / Brand Owner) operational modules for the next release.
3. Remove standalone `/onboarding/` after this candidate (CTO proposal).
4. Version label on screen (currently "Ver.0.10.0 candidate … CEO approval pending"; proposed "Ver 1.0").
5. Official logo asset (current "A" mark is a placeholder — VALIDATION REQUIRED).
6. Merge to main / production promotion of this candidate.
