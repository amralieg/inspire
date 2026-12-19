REQ-1228 (High): GET /api/app answered HTTP 500 on a generated App deployed from a stale shell.
Step 1: origin/dev 65749d6aa already satisfies the row. The fix is in shell_core app_info; app/agent/tests/unit/v141_app_shell_test.py::test_app_info_strips_sql_and_reports_options passes on this dev SHA (1 passed, rerun here). Earlier attempt q1228r1 (merged b52238a13) reached the same conclusion; the row's own note says the cause was a stale deployed shell. No code change needed; no new test needed.
REQ-1228 NOT-WALKABLE 65749d6aa /api/app is a generated-App shell route; the Inspire App answers 404 (q1228r1 walk run 709138411010773 on my-uae). A live row needs a generated App from a full MVP build (lifecycle.mjs), which is not run here. Walk script app/scripts/live_walk/walk1228.mjs is on dev for that run. Proof is the passing test. Row stays for the coordinator to close or schedule.
Lines added/removed: src 0/0, tests 0/0.
D-33: nothing created (no App, job, alert, dashboard or Genie space).
DONE 65749d6aa
