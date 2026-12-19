# q317g7: REQ-317
REQ-317 NOT-WALKABLE (test-only row, no UI surface; no App installed). Earlier results q317s (b8391daab) and q317n (1a73cf3a0) found the 45 failures came from a venv without numpy and sqlglot, not from code; origin/dev b27a6ed39 needs no code change.
REQ-317 serverless proof submitted: full py suite, profile my-adp, sha b27a6ed395526c2791a7179cc053d30f7a29f98e, run 308787278069085.
Created and left behind: no App, job, alert, dashboard, Genie space or schema.
WAITING 308787278069085 my-adp read the run result (python3 app/scripts/serverless_ci.py output or databricks runs get-output); if py suite 0 failed write PASS and DONE <sha>, else list failing files as FAIL
