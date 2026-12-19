# devp05 result (build e32c4d162 = origin/dev)
Runs submitted on my-gcp, serverless, pinned to e32c4d1626f17b43967e56161967f394d1533fca (serverless_ci.py --no-wait):
- py 645478846239885: v144_*, v147_*, v149_*, v166_*, v197_*, v200_*, v203_*, v230_*, rc2_fix_use_case_views, rc2_fix_page_copy, req227_status_words (REQ-229, REQ-230, REQ-238)
- backend 959603354694205: req178Grants, implementLiveVersion, implementAssetVibes (REQ-232, REQ-241)
- frontend 96146309939014: liveSideVersion.ui (REQ-241, has a screen: record TESTS-PASS, walk at final build)
Rows pending the runs: REQ-229, REQ-230, REQ-232, REQ-238, REQ-241.
WAITING 645478846239885 my-gcp poll runs 645478846239885, 959603354694205, 96146309939014 (databricks --profile my-gcp jobs get-run); read raw pass/fail counts; write one line per row (PASS with counts, TESTS-PASS for REQ-241 screen part); on a failure find root cause, fix with fail-first test
