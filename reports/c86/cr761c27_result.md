REQ-761-c27 ALREADY-ON-DEV 5f5e55642 (serverless_ci.py --classic-node-type: one ephemeral job cluster, autoscale 1..8 via CLASSIC_MAX_WORKERS, default stays serverless) and 2b3b08c8c (submit_walk.py, same cap); live check on dev: run 642680951412124 on my-adp SUCCESS, job cluster TERMINATED (docs 88009b42a).
Tests on origin/dev fe8591650: app/agent/tests/test_serverless_ci.py 46 passed; app/scripts/live_walk/test/test_submit_walk.py 7 passed. Fail-first: with app/scripts/serverless_ci.py restored to 5f5e55642~1, test_serverless_ci.py gives 17 failed, 29 passed (includes test_classic_payload_is_one_capped_ephemeral_cluster_and_default_stays_serverless); restored afterwards, tree clean.
No code change: no APP commit. Pre-push: cmp of both notebook copies ok; no JS or agent change. No App, job, alert, dashboard or Genie space created; no new serverless or cluster run submitted. Not walked: CI script has no UI surface.
Lines: src +0 -0, tests +0 -0.
DONE 90ea5d743
