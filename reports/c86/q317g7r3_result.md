# q317g7r3: REQ-317 (continues q317g7r2)
REQ-317 NOT-WALKABLE (test-only row, no UI surface; no App installed). Earlier results q317s (b8391daab) and q317n (1a73cf3a0) found the 45 failures came from a venv without numpy and sqlglot, not from code; origin/dev b27a6ed39 needs no code change.
REQ-317 serverless proof submitted: full py suite, profile my-adp, sha b27a6ed395526c2791a7179cc053d30f7a29f98e, run 308787278069085.
q317g7 run 308787278069085 (my-adp) INTERNAL_ERROR:FAILED, infrastructure: task run 56094907026465 aborted (rc=-6, "Fatal Python error: Aborted") while importing psycopg's libpq during pytest collection; no test ran, 0 passed/0 failed. Not a product failure.
Resubmitted once on another profile: full py suite, my-aws, sha b27a6ed395526c2791a7179cc053d30f7a29f98e, run 987777699783387.
Created and left behind: no App, job, alert, dashboard, Genie space or schema.
q317g7r2 run 987777699783387 (my-aws, py suite 1/1) INTERNAL_ERROR:TIMEDOUT after 3065 s (timeout 3000 s); no log content in the run output, no test result. Infrastructure (one 1/1 shard too slow), not a product failure.
Resubmitted once as 4 shards on my-aws (my-adp is closed, my-gcp is barred for py), sha b27a6ed395526c2791a7179cc053d30f7a29f98e: 1/4=681745215123415, 2/4=417503576114363, 3/4=541799359927767, 4/4=475367181883943.
Created and left behind: no App, job, alert, dashboard, Genie space or schema.
q317g7r3 read the 4 shard runs (sha b27a6ed395526c2791a7179cc053d30f7a29f98e, my-aws); each shard's task was retried once by the job (2 task runs):
- 1/4 681745215123415 TIMEDOUT after 3075 s (second timeout of shard 1; no pytest output): no result.
- 2/4 417503576114363 FAILED, 15 failed / 3908 passed / 163 skipped: v229_genie_relay_stream_test.py (8), v230_genie_output_cap_test.py (6), v166_names_bound_once_test.py (1). Cause: relay loopback ECONNREFUSED [Errno 111] in the serverless sandbox (plus one v166 assertion).
- 3/4 541799359927767 TIMEDOUT; its first task run FAILED 14 failed / 4106 passed: v230_genie_relay_live_log_test.py (10), v144_contract_test.py (2, duckdb "Scalar Function with name timestam..."), v141_app_shell_test.py (1, loopback), v230_app_publish_honesty_test.py (1, assertion).
- 4/4 475367181883943 FAILED, 11 failed / 4726 passed / 27 skipped: v220_genie_crash_test.py (9, loopback refused), v295_app_shell_build_name_error_test.py (2, no Python 3.13 interpreter on the runner).
None of the failing files is among the 12 files the REQ-317 row names (v142_scd, v172, v130, v120, v207, v198, v161, v142_look, v109): the originally listed failures did not recur in the 3 shards that finished. Unproven: shard 1/4 never finished, so the full suite is not shown green.
REQ-317 FAIL (not PASS: shards 2/4, 3/4, 4/4 each have failures, 1/4 has no result). The failures are in unrelated relay/environment tests, not a REQ-317 regression; not fixed here (no repro off serverless, and a repeat of the same shard 1 run timed out twice: no third submission).
Created and left behind: no App, job, alert, dashboard, Genie space or schema.
Tested files to look at first: app/agent/tests/unit/v229_genie_relay_stream_test.py, v220_genie_crash_test.py, v230_genie_output_cap_test.py (loopback bind in serverless sandbox); v295 needs INSPIRE_PRE_314_PYTHON; v144_contract_test.py needs a duckdb version with timestamp functions; shard 1/4 needs a smaller split (8 shards).
DONE 9cc4ab2b174baa43ef53ec5c5640b8881c9b94f3
