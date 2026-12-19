REQ-080 FIXED-ON-DEV b27a6ed39: capped_count/counted_total (app/agent/agent/app_shell/server/shell_sql.py) are wired into the list read; landed 87546a08c, pinned by 04a18b29b (c47pin_req080_test.py). Earlier q080 and q080n reached the same conclusion; no new code needed, so no new test.
REQ-080 PASS serverless run 14299732754602 on my-adp (suite py, sha b27a6ed395526c2791a7179cc053d30f7a29f98e, c47pin_req080_test.py): SUMMARY rc=0 passed=2 failing=0.
REQ-080 NOTE first run 665176293212471 (c47pin + v197_app_ten_million_rows_test.py) aborted rc=-6 SIGABRT at collection: v197 imports v145_lakebase_test, which imports psycopg, and libpq import (psycopg/pq/__init__.py:114) aborts on serverless. Environment, not REQ-080; v197 passed locally on q080 and q080n (71 passed, 1 skipped). Not re-run (same error).
REQ-080 NOT-WALKABLE live: the row's live acceptance (10M-record build, App pages open in the usual time) needs a 10M-row fixture and a screen walk (REQ-AUD-16: the walk is the last step on the final build); no walk script exists in app/scripts/live_walk. The row stays open for that walk.
Nothing created (no App, job, dashboard), so nothing to delete (D-33).
DONE b27a6ed39
