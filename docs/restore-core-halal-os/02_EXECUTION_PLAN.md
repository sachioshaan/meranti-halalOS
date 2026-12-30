# 02 — Execution plan

| Package | Content | Status on this branch |
|---|---|---|
| A — Canonical model & reachability | One application store, migration, routing of legacy screens into the M309 navigation | Done |
| B — Application vertical slice | New/Renewal/Amendment, save/reopen, readiness, review, package, filing record | Done (F-APP-01…08) |
| C — Approvals, schemes, integrations | Configurable approvals, 9-scheme registry, simulated MYeHALAL / MyHALALINGREDIENTS / e-Cert | Done for applications; other operations keep fixed rules |
| D — Remaining OS depth | Facility register, simulated invitations, reminders & escalation, org scoping of CAPA/training | Done (F-OS-04/06/07, F-DAT-02). Food-premises SC02 workspace added after the CEO decision (F-PREM-01) |

Implementation approach: one new inline layer `<script id="meranti-core-restore">` + `<style id="meranti-core-restore-styles">`, inserted after `meranti-m309-core` and before the Modern Light layer so the ML presentation wrappers still apply. Overrides: `m309NavSpec`, `v06AllowedTab` (new tabs only), `v04TabForLegacy`, `openApp`, `v02studio` (+ `screens.v02studio`), and a `v02()` wrapper that runs the one-time migration.
