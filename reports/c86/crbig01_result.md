# crbig01 result (REQ-BIG-01)

REQ-BIG-01 ALREADY-ON-DEV 8242c1010 (backend), 96a185eaa (MVP App shell); both ancestors of origin/dev fe8591650. Tests: backend/test/sqlStatements.test.js + implementHistoryLatency.test.js + bigRetryScreens.test.js 35/35 pass on dev; agent/tests/unit/v141_app_shell_test.py 112 pass, 1 fail (test_a_renamed_column_is_fixed_once_by_the_model_and_the_fix_is_kept, a column-rename repair test unrelated to byte limits; not touched).
Fail-first: with the pre-fix sources of 8242c1010 the same node tests give 26 pass / 6 fail; with the pre-fix shell_db.py of 96a185eaa the shell test file gives 5 failed (incl. the new chunk-fetch tests), 108 pass. So both fixes have red-before/green-after tests; no new test needed.
Closing grep (sql/statements call sites, backend + agent): only backend/lib/sqlStatements.js (EXTERNAL_LINKS for big reads) and agent/agent/app_shell/server/shell_db.py (EXTERNAL_LINKS); the remaining hits are prompt text for the model, not code. No unfixed site.
Gates: cmp of both agent notebooks identical; bundle-agent-notebook.mjs leaves no diff; noCompanyNames 11/11.
Live walk: NOT-WALKED (needs a result over 25 MiB, no such dataset; HARD STOP on creating Apps). 
APP: no code commit (nothing to change).
Not worked: live proof, the unrelated renamed-column test failure.
Created assets (D-33): none.

DONE 343ef2b4c
