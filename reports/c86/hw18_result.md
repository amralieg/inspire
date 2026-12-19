# hw18 result (branch scratch/c98_hw18, dev febd13410)
Build: dry-run v1.6.2-rc.9 from febd13410, installed on the existing App inspire-c98-wb90 (my-gcp), installer run 694580796698222 SUCCESS, App RUNNING/ACTIVE. No App created or deleted; no job or other asset created that needs cleanup (walk jobs were serverless one-off runs 65976178400612, 68917184453489).
Served hash: index-DCl4bUAC.js, index-BHxzpTyg.css, ImplementWizard-DhFHSPka.css, all in the built zip (walk run 68917184453489, rows HASH_SERVED_BUILD desktop+laptop PASS, 0 console errors, no 4xx/5xx).
Home page at 1440x900 and 1280x800 on this build: smoke run 65976178400612, 0 console errors, no 4xx/5xx. Shots: reports/c86/shots/HOME_1440x900.png, HOME_1280x800.png.
REQ-338 NOT-WALKABLE test-suite row (frontend/shell/backend suites green on final head); no screen. Node suites not run: serverless node CI hold (D-G13-14) and GitHub CI run for this branch not cited. Python guard evidence on febd13410: v120 72 passed.
REQ-346 FAIL-NOT-PROVEN live MVP build walk not done (needs a discovery plus a full MVP build, beyond this session's time); unit evidence only: rc2_choice_guard_test.py 9 passed on febd13410. Not a PASS.
REQ-348 NOT-WALKABLE Python full-suite row; the full suite (about 14.9k tests) was not run here. Not a PASS.
REQ-415 FAIL-NOT-PROVEN live AI-function probe walk not done (the probe runs inside the Discover job; no screen walked); unit evidence: req415_ai_function_probe_test.py 25 passed, req415_swallowed_name_error_test.py 3 passed on febd13410. Not a PASS.
REQ-421 NOT-WALKABLE guard-test row: v120_metadata_only_guard_test.py 72 passed on febd13410 (run through pytest, one file). Not a PASS.
Not done: no row was walked on a row-specific screen; the live MVP build (REQ-346) and AI-function probe (REQ-415) walks are still owed; pre-push checks (noCompanyNames, notebook cmp/bundle) not run.
BLOCKED REQ-346 and REQ-415 live walks need a discovery and MVP build run longer than this session's budget; coordinator to schedule
