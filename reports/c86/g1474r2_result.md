# g1474r2 result (REQ-1474)

Step 1: origin/dev (cbd61fded) already satisfies the row. The per-merge serverless gate (serverless_ci.py gate: py in 4 shards + backend, my-adp refused, one PASS|FAIL line per suite, max_retries 0, git archive from the checkout top level) landed in 47eea5c45, 0a4a0b663, 26f17761a, 79d30df2a; merged by 6231906f8 and 7919d0c15. Shell and frontend suites are refused before submit (GitHub-CI-only, REQ-1471).
Check on this branch (= origin/dev): app/agent/tests/test_serverless_ci.py 46 passed (local pytest, 30s). No code change, so no new fail-first test.
Not worked on: the ledger row still says OPEN; closing it is a coordinator ledger edit. Node suites on serverless stay with REQ-1471.
D-33: created no App, job, alert, dashboard or Genie space; no serverless run submitted (CI hold).
REQ-1474 PASS scratch/c98_g1474r2 cbd61fded NOT-WALKABLE CI tooling, no UI; fix already on dev, proof is the passing test file.
DONE cbd61fded
