# devp05 result (build e32c4d162 = origin/dev)
Runs submitted on my-gcp, serverless, pinned to e32c4d1626f17b43967e56161967f394d1533fca (serverless_ci.py --no-wait):
- py 645478846239885: v144_*, v147_*, v149_*, v166_*, v197_*, v200_*, v203_*, v230_*, rc2_fix_use_case_views, rc2_fix_page_copy, req227_status_words (REQ-229, REQ-230, REQ-238)
- backend 959603354694205: req178Grants, implementLiveVersion, implementAssetVibes (REQ-232, REQ-241)
- frontend 96146309939014: liveSideVersion.ui (REQ-241, has a screen: record TESTS-PASS, walk at final build)
Rows pending the runs: REQ-229, REQ-230, REQ-232, REQ-238, REQ-241.
## devp05r1 continuation
my-gcp runs 645478846239885, 959603354694205, 96146309939014 all INTERNAL_ERROR:FAILED before any test ran (0 tests, infrastructure on my-gcp):
- py: Fatal Python error Aborted (rc=-6) importing psycopg/libpq during pytest collection
- backend: OSError [Errno 8] Exec format error: 'node'
- frontend: FileNotFoundError 'npm'
Resubmitted once on my-adp, same SHA e32c4d1626f17b43967e56161967f394d1533fca, same file globs:
- py 61699562172774 (REQ-229, REQ-230, REQ-238)
- backend 462199208168785 (REQ-232, REQ-241)
- frontend 578998606871385 (REQ-241 screen part, walk at final build)
Rows pending the runs: REQ-229, REQ-230, REQ-232, REQ-238, REQ-241.
## devp05r2 continuation
my-adp runs 61699562172774 (py), 462199208168785 (backend), 578998606871385 (frontend) all INTERNAL_ERROR:FAILED, 0 tests ran:
- py: Fatal Python error Aborted (rc=-6) in psycopg/pq import_from_libpq during collection (same as my-gcp)
- backend, frontend: FileNotFoundError 'npm' at `npm ci` (same on my-gcp): the runner probed only `node`
Root cause for npm: serverless_ci_runner.py fell back to the py shard only when node was missing; the image has node without npm. Fixed with suite_to_use (checks npm for shell/frontend, node for backend), fail-first test test_a_node_suite_falls_back_to_py_when_node_or_npm_is_missing (fails on 0ef95ad30^, passes after), closing grep `which(` shows one site. Commit 0ef95ad30.
Note: a frontend/backend run that falls back to the py shard does not prove the node tests; REQ-241 screen part stays unproven unless the run line says suite=frontend.
Resubmitted on my-adp at 0ef95ad30043e2019fa025ef197500ffb60da41a with the current runner (psycopg signal-drop retry included):
- py 249786083838534 (REQ-229, REQ-230, REQ-238)
- backend 86716373148060 (REQ-232, REQ-241)
- frontend 591435632751418 (REQ-241 screen part, walk at final build)
Rows pending the runs: REQ-229, REQ-230, REQ-232, REQ-238, REQ-241.
WAITING 249786083838534 my-adp poll runs 249786083838534, 86716373148060, 591435632751418 (databricks --profile my-adp jobs get-run); read RESULT lines for counts; write one line per row (PASS with counts, TESTS-PASS for REQ-241 screen part); a suite=py line on the backend/frontend runs means node/npm was missing: record NOT-PROVABLE, not PASS
