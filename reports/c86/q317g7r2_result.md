# q317g7r2: REQ-317 (continues q317g7)
REQ-317 NOT-WALKABLE (test-only row, no UI surface; no App installed). Earlier results q317s (b8391daab) and q317n (1a73cf3a0) found the 45 failures came from a venv without numpy and sqlglot, not from code; origin/dev b27a6ed39 needs no code change.
REQ-317 serverless proof submitted: full py suite, profile my-adp, sha b27a6ed395526c2791a7179cc053d30f7a29f98e, run 308787278069085.
q317g7 run 308787278069085 (my-adp) INTERNAL_ERROR:FAILED, infrastructure: task run 56094907026465 aborted (rc=-6, "Fatal Python error: Aborted") while importing psycopg's libpq during pytest collection; no test ran, 0 passed/0 failed. Not a product failure.
Resubmitted once on another profile: full py suite, my-aws, sha b27a6ed395526c2791a7179cc053d30f7a29f98e, run 987777699783387.
Created and left behind: no App, job, alert, dashboard, Genie space or schema.
q317g7r2 run 987777699783387 (my-aws, py suite 1/1) INTERNAL_ERROR:TIMEDOUT after 3065 s (timeout 3000 s); no log content in the run output, no test result. Infrastructure (one 1/1 shard too slow), not a product failure.
Resubmitted once as 4 shards on my-aws (my-adp is closed, my-gcp is barred for py), sha b27a6ed395526c2791a7179cc053d30f7a29f98e: 1/4=681745215123415, 2/4=417503576114363, 3/4=541799359927767, 4/4=475367181883943.
Created and left behind: no App, job, alert, dashboard, Genie space or schema.
WAITING 681745215123415,417503576114363,541799359927767,475367181883943 my-aws read each run result (python3 app/scripts/serverless_ci.py output or databricks jobs get-run-output on its task run); if all 4 py shards report 0 failed write REQ-317 PASS and DONE <sha>, else list failing files as FAIL
