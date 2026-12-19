REQ-080 FIXED-ON-DEV b27a6ed39: capped_count/counted_total (app/agent/agent/app_shell/server/shell_sql.py) are wired into the list read; landed 87546a08c, pinned by 04a18b29b (c47pin_req080_test.py). Earlier q080 and q080n reached the same conclusion; no new code needed, so no new test. Live 10M walk not run (needs a fixture and a screen, REQ-AUD-16).
Serverless proof submitted: run 665176293212471 on my-adp, suite py, files c47pin_req080_test.py + v197_app_ten_million_rows_test.py, sha b27a6ed395526c2791a7179cc053d30f7a29f98e.
Nothing created (no App, job, dashboard), so nothing to delete (D-33).
WAITING 665176293212471 my-adp read the run result (databricks jobs get-run), write DONE with the run id if both files pass
