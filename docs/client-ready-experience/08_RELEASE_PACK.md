# 08 Release pack

| Item | Value |
|---|---|
| PR | https://github.com/Qbone1124/meranti-demo/pull/16 (base `main`, head `claude/project-thread-0fqr8n`) |
| Code commit | `ac0cbd6` (tested 581/581 locally); logo commit re-tested 582/582. Other later commits are documentation only. |
| Candidate version | MERANTI platform Ver 2.2 (shown on the build panel and `/__build` of the Preview) |
| Production | unchanged: `8fab00a`, MERANTI platform Ver 2.1, https://meranti-demo.vercel.app/ |
| Vercel Preview | Created by Vercel for the PR head. URL and status are shown on the PR. From this session it is **not testable** (Vercel Authentication, HTTP 302): hosted smoke = BLOCKED, CEO walkthrough on the Preview needed. |
| CI | PR CI (`pr-ci.yml`) incl. `test:experience`; result on the PR checks tab |

## Release gates
- **Gate A (synthetic demo engineering)**: PARTIAL. P0 UX paths PM-201/202/208 are done and tested. PM-203/204/205/206 are partial. PM-207 logo applied from the Notion brand guideline (guideline still DRAFT, final artwork sign-off open). Cross-browser is BLOCKED. Hosted smoke is BLOCKED. Not all P0 items are closed.
- **Gate B (independent customer UAT)**: HOLD. No observed users.
- **Gate C (real-data Pilot / commercial)**: NO GO.

Recommended use if merged: internal and investor demos, plus guided customer demos with the fictional-data and mock
limitations stated. Not for unassisted customer use and not with real data.

## Proposed release note (docs/RELEASES.md row already added as "candidate"; finalise date and merge SHA at merge)
> **MERANTI platform Ver 2.2**: Assistant method chooser and named resume steps; actionable application readiness with links to the right tab; exception-first historical-import review; no duplicate priority on the dashboard; clear "your turn / waiting / blocked" on Connect requests; checklist answers, committee, members and exports scoped to each organization. Synthetic data only.

## Proposed Notion Product Demo / Update Log text (not edited; for the CEO to post if wanted)
> 2026-12-23 · MERANTI platform Ver 2.2 (candidate, PR #16): client-ready experience pass. See the release note above. Logo: Tanggam from the Notion brand guideline. Open: Firefox/Safari checks, native BM review, human UAT, regulatory expert review.
