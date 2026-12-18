REQ-1228 (High): GET /api/app answered HTTP 500 on a generated App deployed from a stale shell.
Check on origin/dev 92c9a45ed: shell_core app_info returns 200 in tests/unit/v141_app_shell_test.py::test_app_info_strips_sql_and_reports_options (passes). The row's own note says the cause was a stale deployed shell; dev already has the fix, so no code change is needed. Live proof: scratch App inspire-c98-q1228 on my-uae from origin/dev, in progress.
WAITING install-build my-uae the release is being assembled on this worker; next: drive_install.py then walk GET /api/app at 1440x900 and 1280x800
