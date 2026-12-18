On dev (86ad7a2fa): 935f434c7 writes Settings as the App and a refused write is a plain 403; the per-user grant of SELECT+MODIFY on the <result>_assumptions table (result-table MODIFY stays decisions-only, D-PERUSER) is covered by rc2_p55_save_grants_test.py and v150_app_owners_access_test.py; Save uses the shared SaveButton busy state (ScopeSettings.jsx, UseCaseSettings.jsx). Missing: a live walk only; no code is missing.
REQ-232 1440x900 NOT-WALKABLE no screenshot: Settings Save lives in a built per-user MVP App (install, discovery, MVP build, republish), not in the Inspire App shell; no such build exists and one cannot be built within the REQ-1088 5-minute wait rule in this session.
REQ-232 1280x800 NOT-WALKABLE same reason, no screenshot.
REQ-232 PASS-BY-TEST origin/dev 86ad7a2fa: uv run pytest rc2_p55_save_grants_test.py v150_app_owners_access_test.py = 24 passed (sqlglot installed for the run). No code change, so no fail-first test is possible; the earlier q232 branch test (3d0a74a2c) is not on dev and was not copied.
No App, job, alert, dashboard or Genie space created (D-33: nothing to delete).
DONE f90628d9d
