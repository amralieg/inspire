REQ-1229 FIXED scratch/c98_xreq1229 65749d6aa already on dev: fix b4552de1f (merged a282031b5) makes viewer_gate probe the listed sources of an MVP App whose pages read only the result table (C82-MVPAPP-403); fail-first test in app/agent/tests/test_sec02_at1_inside_gate.py (2 failed with the fix reverted, 10 passed on dev; recorded in reports/c86/q1229_result.md). No code change on this branch (0 lines added or removed, src and tests).
Proof: serverless run 366507218965905 (my-aws, inspire-ci py, test_sec02_at1_inside_gate.py, f039e503e) TERMINATED:SUCCESS, 10 passed. git diff f039e503e origin/dev on shell_core.py and that test file is empty, so the result holds for dev 65749d6aa. Local pytest not available on this Arclet; no new serverless run submitted.
NOT-WALKABLE: the 403 needs a generated MVP App from a completed discovery and MVP build run; the passing test is the proof.
No App, job, alert, dashboard or Genie space created, nothing to delete (D-33).
DONE 65749d6aa
