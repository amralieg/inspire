REQ-080 on dev (86ad7a2fa): capped_count/counted_total (app/agent/agent/app_shell/server/shell_sql.py:5030-5034) are wired into the list read; pinned by 04a18b29b (c47pin_req080_test.py). Missing: no live proof of a 10M-record build with App pages opening in the usual time.
REQ-080 unit PASS fresh run on 86ad7a2fa: c47pin_req080_test.py + v197_app_ten_million_rows_test.py = 71 passed, 1 skipped. No code change needed, so no new test.
REQ-080 1440x900 BLOCKED no screenshot: no walk script or 10M-row fixture exists in app/scripts/live_walk (checked the directory listing), no scratch App was installed.
REQ-080 1280x800 BLOCKED same reason as 1440x900.
WAITING none-yet my-uae setup in progress (builder q080nc1 started; fixture+install next)
