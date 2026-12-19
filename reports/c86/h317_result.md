# h317: REQ-317 (continues xreq317)
Step 1: origin/dev already satisfies the row: no code defect. xreq317 (60a32f9a6) re-verified the named files green on dev 3814bbfd0 in a fresh venv; q317n/q317s found the 45 failures were a venv without numpy, sqlglot, psycopg. Not re-fixing.
Step 3: NOT-WALKABLE (test-only row, no UI). Proof is a serverless py run of all eight named families (v142 v172 v130 v120 v207 v198 v161 v109) on dev c873f7c8a, my-aws, run 63504174340019 (submitted, not yet read).
Lines added/removed: src 0/0, tests 0/0.
Created: no App, job, alert, dashboard, Genie space or schema.
WAITING 63504174340019 my-aws read the run result (databricks runs get-output), write REQ-317 PASS|FAIL line with counts, then DONE
