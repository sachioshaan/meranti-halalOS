# ADR-001 — Domain ownership in the single-file demo

Status: **APPROVED for the Ver.0.10.0 candidate** (engineering decision; product approval pending with the release) · Date: 2026-12-07

## Context

The demo is one static HTML file whose scripts were layered over several releases (0.7 → 0.9.5 → r11 → r13). r12/r13 added a UX layer by wrapping global functions (`visibleNav`, `v05Home`, `r08Flow`, `v05AuditBoard`, `v095AgentProjects`, `v07Onboarding`) and rendering several times during load. The PM brief forbids competing stores and new global overrides.

## Decision

1. **Authoritative stores do not change.**

```mermaid
flowchart LR
  T[D.tenancy<br/>organizations · facilities · users · memberships · registrations] -->|identity & membership| C{mxCan}
  V[D.v02<br/>relationships · invitations · products · ingredients · bom · applications · documents<br/>requests · grants · deliveries · impacts · reviews · tasks · certReviews · settings · audit] --> P[projections]
  M[D.v02.migration<br/>import jobs · staged rows] -->|publish by HE| V
  R[D.registration<br/>onboarding progress] -->|provision| T
  X[D.v095<br/>connected-source staging · derived tasks/alerts · AI projects] -->|read only| P
  P --> UI[mxDashboard · mxWorkItems · mxCertRows · mxActivation · mxRequestDetail · mxGuide]
  C --> UI
```

2. New data is **additive** inside the authoritative store: `v02.invitations`, `v02.certReviews`, `v02.settings.expiringSoonDays`, `impact.severity/assignee/due/history`, `task.outcome`, `tasks[kind='prep']`, `organization.scheme`. Old saved data loads unchanged (DOM-02); missing fields get defaults when read.
3. Everything the UX shows is a **projection** computed on render (activation, date status, evidence status, work items, request progress). Nothing is cached in a second store.
4. One authorization point: `mxCan(action, org, user)` with `MX_MATRIX`. New keys: `relationship.invite`, `relationship.decide`, `relationship.revoke`, `cert.review`, `capa.update`.
5. **No new global overrides.** The r12/r13 wrappers were removed. `visibleNav` now returns `mxNav()` directly (the r06 menu stays in source as `visibleNavR06`); the studio view map calls `mxDashboard`, `mxCertificatesView`, `mxCapaGuide`, `mxAgentIntro`, `mxImportGuide`, `mxRelationshipsCard` and `mxAskPanel` directly; the step-4 start options are rendered by `r08Flow`; v095's `visibleNav` override was removed (its entries are in `mxNav`). The app renders once, after every script has loaded (`meranti-init`).
6. Wrapper chains that pre-date r12 (login, `r08Next/Flow/Back/Skip/Provision`, `r09*`, `v02TabButtons`, `v06HomeOrg`, `v06AllowedTab`, `resetDemo`, `render`, `loginScreen`, `changeCapa`) are **left as they are** and documented; rewriting them was judged riskier than their cost for this release.
7. Relationship checks in `v02CreateRequest` / `v02Deliver` use the product's own organization instead of the hard-coded `SUP-A`, so a newly invited supplier works with the same rules.

## Consequences

* Fewer moving parts: the UX layer is one script (`meranti-v010`) plus one style block.
* The demo still has client-side authorization only (not a security boundary). See the gap register.
* Scheme codes `PR`, `PM`, `OEM` remain the internal keys for SC01, SC02, SC08 so stored records stay valid; labels always show SC01–SC09.
