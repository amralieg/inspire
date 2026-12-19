# g1474 result (REQ-1474)

Step 1: origin/dev (d28e84d1d) already satisfies the row. The per-merge serverless gate (`serverless_ci.py gate`: py in 4 shards + backend, my-adp refused, one PASS|FAIL line per suite, max_retries 0, git archive from the top level) landed in 47eea5c45, 0a4a0b663, 26f17761a, 79d30df2a and was merged by 6231906f8 and 7919d0c15. Shell and frontend are refused before submit (GitHub-CI-only, REQ-1471), and a refused suite counts as that suite's FAIL.
Check on this branch (= origin/dev): app/agent/tests/test_serverless_ci.py 46 passed. No code change needed, so no new fail-first test.
Not worked on: the ledger row still says OPEN; closing it is a coordinator ledger edit. Node suites on serverless stay with REQ-1471.
D-33: created no App, job, alert, dashboard or Genie space; no serverless run submitted (CI hold). Local scratch venv /tmp/g1474venv only.
REQ-1474 NOT-WALKABLE scratch/c98_g1474 d28e84d1d CI tooling, no UI; fix already on dev, proof is the passing test file.
DONE d28e84d1d
