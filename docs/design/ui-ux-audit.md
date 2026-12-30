# UI/UX audit — M309 (baseline 309541e)

Status: PROPOSED. Method: code reading + real Playwright screenshots (`screenshots/`, before = 309541e, after = M309 candidate)
+ automated overflow and axe-core (WCAG 2 A/AA) runs. No brand assets were invented.

| ID | Finding | Evidence | Severity | Action in M309 |
|---|---|---|---|---|
| UX-A1 | Obsolete brand "AI HALAL" in every page eyebrow and the modal header | CONFIRMED (before-dashboard-1280.png) | High (brand) | IMPLEMENTED: "MERANTI / <navigation group>" |
| UX-A2 | Every workflow screen titled "MERANTI · Halal Operating System" — users cannot tell which screen they are on | CONFIRMED (before-certificates-1280.png) | High | IMPLEMENTED: title = screen name, subtitle = organization workspace |
| UX-A3 | Sidebar footer said "Demo Specification Ver.0.7" | CONFIRMED (CR) | Medium | IMPLEMENTED: "MERANTI · Synthetic demo build" |
| UX-A4 | Impact & QA/HE approvals under Connect although they are internal decisions | CONFIRMED | High (IA) | IMPLEMENTED: moved to Halal Operations |
| UX-A5 | No place to see everything waiting for review across imports | CONFIRMED | High | IMPLEMENTED: Review Inbox + Import History |
| UX-A6 | Two progress models in onboarding (7-step bar + Studio sub-steps) | CONFIRMED | High | IMPLEMENTED: one five-stage model |
| UX-A7 | Warning pills 4.1:1 contrast at 11 px (needs 4.5:1) | TESTED (axe color-contrast) | Medium (a11y) | IMPLEMENTED: warning foreground token |
| UX-A8 | Design tokens declared 3–4 times with different values across style blocks | CONFIRMED (CR: --pine ×3, --muted ×4, --mint ×3) | Medium | IMPLEMENTED: one canonical token block equal to the effective values (no visual change) |
| UX-A9 | Logo mark is a letter "A" placeholder | CONFIRMED | High (brand) | VALIDATION REQUIRED — official asset needed from Brand/Creative; not replaced |
| UX-A10 | Food Premises personas shown inside the manufacturer workspace | CONFIRMED | Medium | IMPLEMENTED: own organization and navigation |
| UX-A11 | Mixed corner radii (8/9/10/11/12/13/20 px) | CONFIRMED (CR) | Low | DEFERRED: radius tokens defined; legacy rules not rewritten (regression risk) |
| UX-A12 | BM strings are machine drafts | CONFIRMED | Medium | VALIDATION REQUIRED (native review) |
