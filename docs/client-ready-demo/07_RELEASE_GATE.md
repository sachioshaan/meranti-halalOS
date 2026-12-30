# 07 · Release gate evidence and manifest

## Workflow changes (this PR)
`.github/workflows/pr-ci.yml`: adds `push` to `main` (CI only, never deploys), `concurrency`, `report:onboarding`, `test:client-ready`, syntax check of `public/client-ready/*.js`, `npm audit` (report only), upload of `tests/results/` as artifact `test-results-<sha>`, and records the SHA under test.

Proposed stable required-check name: **`PR CI (demo) / test`**.

## Protection settings (read-only)
Branch protection / rulesets and Vercel deployment-protection settings were **not read and not changed** from this environment (no admin scope; changes are security-sensitive and need explicit CEO approval). Therefore: **no merge gate is enforced by this PR** — governance blocker.

Admin steps (for an authorized repository administrator, after CEO approval):
1. GitHub → Settings → Rules → Rulesets → New branch ruleset for `main`.
2. Require a pull request before merging (1 approval), block force pushes and deletions.
3. Require status checks to pass → add `PR CI (demo) / test`; require branches to be up to date.
4. Vercel → Project → Settings → Git: keep Production branch `main`; confirm Preview deployments for PRs.

## Release manifest (to be completed per release)
| Field | Value for this candidate |
|---|---|
| Base SHA | 36b4a5173484a9903ac7284561f378d9ba6bdfc2 |
| Candidate SHA (code) | bc468bb (docs added on top; see PR head) |
| Branch / PR | claude/project-thread-0fqr8n / see PR |
| CI job | recorded in the PR after the run |
| Vercel Preview URL / deployment SHA | recorded in the PR when Vercel reports it |
| Environment | Preview (synthetic data only) |
| Local results | 550/550 ([05](05_TEST_RESULTS.md)) |
| Approval record | **none yet** — CEO approval required before merge |

## Rollback (after a separately approved release)
Vercel → Deployments → previous Production deployment → *Promote to Production* (instant), or `git revert -m 1 <merge sha>` on main through a PR. Verify `/__build` shows the expected SHA afterwards.

## Diagnostic logging (proposal)
Synthetic-only, no personal data: `{ts, sha, env, route, event, outcome, durationMs}`; no request bodies, no file contents, no identifiers beyond demo IDs.
