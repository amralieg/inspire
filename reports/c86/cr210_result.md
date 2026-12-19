# cr210d result (REQ-210, Critical)

REQ-210 ALREADY-ON-DEV 6e18ce464 app/agent/tests/unit/rc2_fix_candidate_leak_test.py 6 passed, rc2_fix_versioned_cleanup_test.py + rc2_as_is_reuse_test.py 14 passed 1 failed (see below)
REQ-210 ON-DEV: the published Genie, App, dashboard and stored-artifact outputs go through _implement_live_names (inspire_lib.py, and its copy in dbx_inspire_ai_agent.ipynb, cmp-identical), so no `__candidate` view name is published (REQ-202 class). Side-App naming and versioned-view cleanup are covered by rc2_fix_versioned_cleanup_test.py (REQ-235, REQ-238), 20 passed together with the leak test.
Fail-first proof: with _implement_live_names made to return its input (mutation of the notebook copy, restored by git checkout, not committed) rc2_fix_candidate_leak_test.py gives 3 failed, 3 passed; unmutated dev gives 6 passed. A test already covers the behaviour, so no test was added and no code changed.
noCompanyNames.test.js: 11 pass, 0 fail. cmp of the two agent notebook copies: identical.
Not done: the live re-walk (REQ-210 live proof) is NOT-WALKED: the L-gen and L-fix hard stops forbid Preview, Readiness, Validate, Repair and MVP runs, and the row's check needs a publish run.
Unrelated failure seen on dev, not touched: rc2_as_is_reuse_test.py::test_an_as_is_alert_rebuild_keeps_the_published_condition_with_no_genie_round fails (no query contains "SELECT 1 AS triggered"); not a REQ-210 path, needs its own row.
No App, job, alert, dashboard or Genie space was created (D-33: nothing to delete).

DONE 6e18ce464
