# mtrJ result: merge train J (scratch/c98_mtrJ, base origin/dev d3e8b1a94)

## Per branch
- c98_q1317r4 MERGED (REQ-1317: Records counted shows Not set, never 0; walker walkvaluerecords0 + test)
- c98_q1469r2 MERGED (REQ-1469: launcher forwards readable-tables and metadata-snapshot params; lifecyclePlan walker fix; req593e test)
- c98_q1470g6r4 MERGED (REQ-1470: implement-cell outcome contract guard; generated discover/generate notebooks conflicted, took dev side and regenerated)
- c98_q1475psyr1 MERGED (REQ-1475: runner probes psycopg import, a dropped --files file is an error)
- c98_q175r5 SUPERSEDED-BY dev 254f984dc and daed72908 (REQ-175: its walker fixes, exact schema Expand name and Finished Discover run, already on dev as expandSchemaName and discoverEndedWell; 5 walker files conflict; product part already on dev 207090a9a)
- c98_q271g7r3 MERGED (REQ-271: p73 placeholder fix plus one new test; no existing assertion edited)
- c98_q277g7r2 MERGED (REQ-277: duplicate _implement_widget_read / _implement_group_by_substitutes definitions removed from inspire_lib; notebooks regenerated)
- c98_q357nr11 MERGED (REQ-357: Discover wait ends on a finished session when the Monitor has no job line; walkpick/journey conflict kept both additions)
- c98_q418f1r4 MERGED (REQ-418: walkq418.mjs walker fix; product already on dev)
- c98_q418n SUPERSEDED-BY c98_q418f1r4 (REQ-418: its sourceAccess.js change is older than dev, which since moved the check to one shared schema listing; merging it would revert that)
- c98_q434f1r5 MERGED (REQ-434: walk434 steps all Calculate pages and waits for a loading Next)
- c98_q434g7 SUPERSEDED-BY c98_q434f1r5 (REQ-434: same walk434 fix, older)

No hunk dropped for editing an existing assertion, threshold or expected value (checked: no removed test lines in any merged branch). Severity of each row was not available to this session; no hunk was excluded as Medium-or-lower. Coordinator review should confirm the REQ rows are Critical/High.

## Gates after the merge
- bundle-agent-notebook leaves no diff; embed check and gen_notebooks check pass; both dbx_inspire_ai_agent.ipynb copies cmp-identical, 5,849,377 B each; discover/generate 2,979 and 2,966 B; every code cell ast.parse OK; no conflict markers.
- Frontend dist: no conflict, no UI source changed by merged branches, no rebuild needed.

## Raw pass counts (local, venv pytest, node 24)
- app/agent/tests/unit/req593e_readable_tables_test.py: 4 passed
- app/agent/tests/unit/v215_outcome_contract_test.py: 21 passed, 5 failed (the 3 tests this train added or fixed, -k "formula or outcome_missing": 3 passed)
- app/agent/tests/unit/p73_placeholder_default_test.py: 7 passed
- app/agent/tests/test_serverless_ci.py: 26 passed (dev: 24)
- scripts/live_walk/test/walkvaluerecords0.test.mjs: 5 pass 0 fail
- scripts/live_walk/test/lifecyclePlan.test.mjs: 24 pass 0 fail
- scripts/live_walk/test/walkreviewwait.test.mjs: 4 pass 0 fail
- scripts/live_walk/test/walk434.test.mjs: 2 pass 0 fail
- backend/test/noCompanyNames.test.js: 11 pass 0 fail

## Failures also red on origin/dev
- v215_outcome_contract_test.py: the same 5 tests fail on origin/dev d3e8b1a94 (identical failing set, compared by test id): the_same_failure_twice_after_a_notebook_rebuild..., a_retry_the_model_picks_never_promises..., the_same_check_failing_the_same_way_after_a_retry..., a_passing_platform_failure_still_offers_a_plain_retry, and one more in that file. Not caused by this train.

## Serverless runs
- py suite, my-aws, tip 7919588786535b121593f0200ce1f2609ab49abb, files req593e_readable_tables_test, v215_outcome_contract_test, p73_placeholder_default_test, test_serverless_ci: run 471294421825617 (submitted --no-wait, result not read yet). Expect the same 5 v215 failures that are red on dev.
- backend suite: NOT submitted. The brief names it, but the standing hold D-G13-14 (REQ-1471 node fix not on dev; about 68% fail on setup) forbids a new serverless node-suite run on any profile. Node proof for this branch is the local runs above; GitHub CI for the pushed branch is for the coordinator to cite.

## Created and cleaned (D-33)
No App, job, alert, dashboard or Genie space created. Local only: temporary dev worktree and venv under /tmp, removed or disposable.

## Not worked
Walks (no UI change in this train; walker scripts only); row severities were not checked; frontend dist not rebuilt (no UI source changed).


## mtrJr1 continuation: serverless py result (my-aws)
- Run 471294421825617 (task 874569406981198), my-aws, tip 7919588786535b121593f0200ce1f2609ab49abb: TERMINATED SUCCESS, pytest "63 passed in 12.56s", 0 failed, across req593e_readable_tables_test, v215_outcome_contract_test, p73_placeholder_default_test, test_serverless_ci.
- This differs from the local run: the 5 v215 failures seen locally (also red on dev locally) PASSED on serverless, so they are environment-specific to the local venv, not a defect of this train.
- Backend suite: not submitted (hold D-G13-14); node proof is the local runs above and GitHub CI of the pushed branch for the coordinator.
- Created and cleaned (D-33): no App, job, alert, dashboard or Genie space created by this continuation.

DONE 7919588786535b121593f0200ce1f2609ab49abb
