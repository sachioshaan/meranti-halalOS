# 10 Release and Preview, Ver 2.6

| Item | Value |
|---|---|
| Status | **Candidate. Not merged, not in Production** |
| Pull request | https://github.com/Qbone1124/meranti-demo/pull/20 (to `main`) |
| Branch | `feature/meranti-v26-existing-completion` |
| Frozen code | `1c07b8a` |
| Preview | https://meranti-demo-git-feature-me-457237-mrryo1124-gmailcoms-projects.vercel.app |
| Preview check | Vercel reports the deployment as ready. The page asks for a Vercel sign-in, so its screens could not be tested from the build environment |
| CI | [checks on PR 20](https://github.com/Qbone1124/meranti-demo/pull/20/checks). The first complete run ([52247564789](https://github.com/Qbone1124/meranti-demo/actions/runs/52247564789), code `1f73001`) failed one check in every browser: a 3px sideways scroll at 360px in Malay, caused by the wider fonts on the CI machines. It was reproduced locally, fixed in `1c07b8a`, and is now covered by its own check. |
| Production | https://meranti-demo.vercel.app stays on Ver 2.5, `01ed5ed` |

## Gate A

| Condition | Result |
|---|---|
| A001 to A071 have a disposition | Yes, see 02. None is blocked |
| All P0 defects found are fixed | Yes |
| Full regression on the frozen code | 901 of 901 |
| Ten journeys | Nine passed; journey 10 (Preview) needs a signed-in person |
| Expert, native speaker, user tests | Not done, VALIDATION REQUIRED |

Technical acceptance is given for the start of Ver 2.7. It is not a release approval.

## Found after the freeze, while Ver 2.7 was built

Two older dead ends exist in Ver 2.5 and in this candidate. Both are fixed in Ver 2.7 (pull request 21), not here, because this code is frozen.

- A new food premises or service application cannot finish the simulated handoff: the field "Products / menu" stays empty. Manual recording of a filing works.
- An application whose approval ended because linked evidence got a new version cannot be submitted again.

## If the CEO approves the release

1. Merge pull request 20 with a merge commit. Merging deploys to Production.
2. Check `/__build` for the new commit and Ver 2.6, then run the journeys against Production.
3. Set the date in `docs/RELEASES.md` and update Notion.

Going back: revert the merge commit through a pull request. Data saved by Ver 2.6 still opens in Ver 2.5.
