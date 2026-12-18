# q327n: REQ-327 (High)

On dev (origin/dev 86ad7a2fa): the date filter reads its bounds and the scope probe from one TRY_CAST expression (fix e80ada8d6, fail-first tests 8409a66a4, both ancestors of dev). A scope probe that sums to NULL or a truly empty scope is a CHECK_NOTE ("zero matches, not a filter problem"), not CHECK_FAILED. Missing: nothing in code; only a live walk.

Closing grep: the failing message text "found no dates" appears 0 times under app/agent/agent (was the shell_core.py App-check failure of the row); "zero matches" CHECK_NOTE sites: shell_core.py 4716, 4805, 4979, shell_sql.py 3639.

REQ-327 PASS (code, unit) app/agent/tests/unit/rc2_date_filter_scope_test.py: 10 passed on dev 86ad7a2fa, incl. test_a_scope_probe_that_sums_to_null_is_a_note_not_a_failure_or_a_crash.
REQ-327 BLOCKED (walk 1440x900) NOT-WALKABLE here: the row's trigger is a forecast MVP build (discovery, then MVP, then the App check) that takes hours on serverless; REQ-1088 forbids waiting on it. No screenshot taken.
REQ-327 BLOCKED (walk 1280x800) same reason; no screenshot taken. Nothing installed, so no App, job or space to delete.

The coordinator decides whether a unit-proven row counts as DONE or needs a forecast-MVP walk run by the coordinator on serverless.
Earlier result on remote: scratch/c98_q327 (e67443452) reached the same finding.
BLOCKED live walk not run (hours-long forecast MVP build); code and unit proof on dev 86ad7a2fa
