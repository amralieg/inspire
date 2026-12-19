# mtrL merge train L (tip code SHA 4b34ab3db1c3842ca45ff908e8b5835b5cfb7caf, branch scratch/c98_mtrL, base origin/dev d3e8b1a94)

All 12 branch results end DONE. Row severity was not in the briefs; every REQ was treated as a feature row (Critical/High). No hunk was dropped as Medium-or-below.

## Branches
- c98_q483r10 (REQ-483) SKIPPED: conflicts in the walker (mvp.mjs, mvpChecks.mjs, 2 walker tests) with dev, which already has the equivalent (topmost-dialog locator wkx3r4, cause quoting, 02a90608f/6bfe77b63); resolving needs guessing intent. Its own result: product walk B06 FAIL, no product change.
- c98_q495f5r3 (REQ-495) MERGED (walk495.mjs + walk495.test.mjs).
- c98_q514r7 (REQ-514) SKIPPED: conflicts in 5 walker files (journey, matrix, walk1234, walk593refusal, walkpick test); product row already on dev (fe985a594), no product code in branch.
- c98_q516f5 (REQ-516) MERGED, but its walk516.mjs hunk raising the row bound 60-200 to 60-240 DROPPED (threshold edit); the additive 2-line clamp check kept. rc_install.py / v210 test were already on dev.
- c98_q526f5r3 (REQ-526) MERGED (walk526.mjs).
- c98_q545r2sr2 (REQ-545, REQ-752) MERGED (walk545.mjs).
- c98_q550r5 (REQ-550, REQ-544) MERGED (walk550.mjs + test).
- c98_q553fr1 (REQ-553, REQ-575) MERGED (walk553 route /#/start; includes q553r3).
- c98_q553r3 (REQ-553, REQ-554) SUPERSEDED-BY c98_q553fr1 (already contained in it; merge was empty).
- c98_q567r1sr5 (REQ-567, REQ-620) MERGED (walk620.mjs, screenshots).
- c98_q571sr4 (REQ-571) MERGED (walk571.mjs, screenshots).
- c98_q582g7r1sr1 (REQ-582, REQ-585, REQ-1471) MERGED (serverless_ci_runner.py glob fix + test).
No duplicates among the list other than q553r3/q553fr1. Product code (app/backend, frontend, agent) unchanged by the train; no UI change, so no dist rebuild.

## Gates
- bundle-agent-notebook.mjs: empty diff. Both notebooks cmp-identical, 5,850,802 B each (< 6,000,000), every code cell ast.parse OK (3 cells).
- embed check (app/agent: python3 agent/app_shell/embed.py check --build): "generated notebooks current; app_shell.b64 and the notebook pins match the repo".
## Raw pass counts (local)
- backend/test/noCompanyNames.test.js: 11 tests, 11 pass, 0 fail
- scripts/live_walk/test/walk495.test.mjs: 11 tests, 11 pass, 0 fail (new on train; absent on dev)
- scripts/live_walk/test/walkRoutes.test.mjs: 195 tests, 193 pass, 2 fail (dev: 194 tests, 192 pass, 2 fail)
- app/agent/tests/test_serverless_ci.py: 25 passed (dev: 24 passed)
## Failures also red on dev
- walkRoutes.test.mjs: "route /#/ is not a hash the app resolves" and "route /#/home/agent is not a hash the app resolves" (same 2 on origin/dev).
## Serverless / CI
- py suite, my-aws, test_serverless_ci.py: run 564593113952187 (submitted, not awaited, REQ-1088).
- backend suite on my-aws NOT submitted: the SERVERLESS CI HOLD (D-G13-14) forbids node-suite serverless runs until the REQ-1471 node fix is on dev; the train changes no backend file. GitHub CI run for the branch: none listed at push time (gh run list returned no runs).
## Cleanup
Created no App, job, alert, dashboard or Genie space. Temporary worktree /tmp/mtrL_dev and venv outside the repo are scratch.

- Continuation mtrLr1: serverless py run 564593113952187 on my-aws (inspire-ci py 1/1, sha 4b34ab3db1c3842ca45ff908e8b5835b5cfb7caf, files test_serverless_ci.py): TERMINATED:SUCCESS (read via databricks jobs get-run).
- Backend serverless run not submitted: SERVERLESS CI HOLD (D-G13-14) still applies; train changes no backend file. Created no App, job, alert, dashboard or Genie space (D-33: nothing to delete).

DONE 4b34ab3db1c3842ca45ff908e8b5835b5cfb7caf
