# h1474 result (REQ-1474)

Step 1: origin/dev (32288d39c) did NOT satisfy the row: no `gate` in app/scripts/serverless_ci.py; the earlier attempts (q1474..q1474r3, DONE 02f329941) sat unmerged on their own branches, based on an older dev.
Step 2: re-landed them on current dev (cherry-pick of 90b084463, abaaa6b76, 02f329941 with a test-file conflict resolved by keeping both sides): `serverless_ci.py gate` = one command, py in 4 shards + backend + shell + frontend through the existing submit/poll path, round-robin over my-aws/my-uae/my-gcp, my-adp refused, one PASS|FAIL line per suite, exit 0 only when every run SUCCESS; git archive from the checkout top level; task max_retries 0 so a failed suite reports FAILED not TIMEDOUT.
Dev's REQ-1471 now refuses shell/frontend before submit (GitHub-CI-only); two of my gate tests assumed they submit. Updated my own new tests (no decided test touched): all-SUCCESS uses py+backend; new test asserts a refused suite is that suite's FAIL while the rest still run.
Fail-first: test_serverless_ci.py on origin/dev's serverless_ci.py: 9 failed, 33 passed; on this branch 42 passed. Closing grep: no other `git archive` site under app/scripts; every runs/submit builder carries max_retries 0.
Pre-push: noCompanyNames 11/11, notebook copies identical, bundle script leaves no diff. Lines: src +100 -4ish (serverless_ci.py), tests +~110.
D-33: created no App, job, alert, dashboard or Genie space; no new serverless run (CI hold, no new runs needed: earlier live py gate runs are in q1474r3 result).
REQ-1474 NOT-WALKABLE scratch/c98_h1474 79d30df2a CI tooling, no UI; proof is the passing test on the branch plus the earlier live py gate runs. Node suites on serverless stay with REQ-1471.
DONE b14ffb5440bbbd95726eead4ec3165a3a21047c1
