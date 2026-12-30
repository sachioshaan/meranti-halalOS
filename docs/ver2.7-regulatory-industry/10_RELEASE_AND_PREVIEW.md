# 10 Release and Preview, Ver 2.7

| Item | Value |
|---|---|
| Status | **Candidate. Not merged, not in Production** |
| Pull request | https://github.com/Qbone1124/meranti-demo/pull/21, base: the Ver 2.6 branch of [pull request 20](https://github.com/Qbone1124/meranti-demo/pull/20) |
| Branch | `feature/meranti-v27-regulatory-industry` |
| Code | `fd1cdc0` |
| Preview | https://meranti-demo-git-feature-me-df5a41-mrryo1124-gmailcoms-projects.vercel.app |
| Preview check | Vercel reports the deployment as ready. It asks for a Vercel sign-in, so its screens could not be tested from the build environment |
| CI | see [checks on PR 21](https://github.com/Qbone1124/meranti-demo/pull/21/checks) |
| Production | https://meranti-demo.vercel.app stays on Ver 2.5, `01ed5ed` |

## Gate B

| Condition | Result |
|---|---|
| B001 to B061 have a disposition and a positive and a negative test | Yes, see 02. B054 and B055 are partial |
| Scenarios B-E2E01 to 20 | 19 passed. 14 (hosted Preview) needs a signed-in person |
| Full regression | 1224 of 1224 |
| Data of Ver 2.5 and 2.6 | Opens with every record |
| Expert, native speaker, user tests | Not done, VALIDATION REQUIRED |

## If the CEO approves the release

1. Merge pull request 20 with a merge commit and check Production (Ver 2.6).
2. Change the base of pull request 21 to `main`, wait for the four checks, then merge it with a merge commit.
3. Check `/__build` for Ver 2.7 and run the journeys against Production.
4. Set the dates in `docs/RELEASES.md` and update Notion.

Going back: revert the merge commit of pull request 21 through a pull request. Data saved by Ver 2.7 still opens in Ver 2.6.
