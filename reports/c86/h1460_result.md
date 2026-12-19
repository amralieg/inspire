# h1460 result (REQ-1460)

Step 1: origin/dev (85941850f) already satisfies the row. The fix commits are ancestors of dev: e5c099510 (reruns once on signal death, drops psycopg test files), 543e3ac7d (drop matches real imports, not mentions), da6228346 (lazy-import follow). No new code needed; no duplicate.
Evidence the acceptance check ("a shard reports real pass/fail counts") holds on a dev-contained build: devp04r6 on my-aws at e9bb5490d (ancestor of dev), runs 1028482964330560, 9554606227377, 720050547510277: shard 3/3 "18 failed, 5127 passed, 41 skipped"; total 41 failed, 16624 passed, 232 skipped, with test names surfaced (no rc=-6 aborts). Earlier: q1460r4 on my-uae 4/4 (49216a063).
Local: app/agent/tests/test_serverless_ci.py 33 passed on dev.
Live walk: not walkable in the UI (CI helper, no screen). Proof is the runs above plus the passing test file. No new serverless run submitted (node hold; py proof already exists).
Not being worked on: REQ-1475 (psycopg guard over-drops v140_implement_test.py; its own row), REQ-1471 node hold. D-33: no App, job or schema created.

REQ-1460 NOT-WALKABLE 85941850f origin/dev contains e5c099510, 543e3ac7d, da6228346; real counts in my-aws runs 1028482964330560, 9554606227377, 720050547510277 (16624 passed, 41 env failures); test_serverless_ci.py 33 passed
DONE 85941850f
