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
WAITING 61699562172774 my-adp poll runs 61699562172774, 462199208168785, 578998606871385 (databricks --profile my-adp jobs get-run); write one line per row (PASS with counts, TESTS-PASS for REQ-241 screen part); on a failure find root cause, fix with fail-first test
