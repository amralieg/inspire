# q317g7r1: REQ-317 (continues q317g7)
REQ-317 NOT-WALKABLE (test-only row, no UI surface; no App installed). Earlier results q317s (b8391daab) and q317n (1a73cf3a0) found the 45 failures came from a venv without numpy and sqlglot, not from code; origin/dev b27a6ed39 needs no code change.
REQ-317 serverless proof submitted: full py suite, profile my-adp, sha b27a6ed395526c2791a7179cc053d30f7a29f98e, run 308787278069085.
q317g7 run 308787278069085 (my-adp) INTERNAL_ERROR:FAILED, infrastructure: task run 56094907026465 aborted (rc=-6, "Fatal Python error: Aborted") while importing psycopg's libpq during pytest collection; no test ran, 0 passed/0 failed. Not a product failure.
Resubmitted once on another profile: full py suite, my-aws, sha b27a6ed395526c2791a7179cc053d30f7a29f98e, run 987777699783387.
Created and left behind: no App, job, alert, dashboard, Genie space or schema.
WAITING 987777699783387 my-aws read the run result (python3 app/scripts/serverless_ci.py output or databricks jobs get-run-output on its task run); if py suite 0 failed write PASS and DONE <sha>, else list failing files as FAIL
