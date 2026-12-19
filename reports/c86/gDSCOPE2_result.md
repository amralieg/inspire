# gDSCOPE2 (D-SCOPE2, Medium)
Step 1: origin/dev cbd61fded already satisfies the row; no code change on this branch. Landed in the rc.2 squash e80ada8d6.
- Open work = current, not held back, data_quality_flag 'ok': app_shell/server/shell_sql.py checked_sql / window_conditions.
- 'Could not be checked' filter: shell_sql.py unchecked_conditions; web test uncheckedWork.test.mjs.
- Genie counts the same scope: inspire_lib.py implement_scope_fact.
- Wake now: web/src/records.js WAKE_WORD; test p52WorkActions.test.mjs.
Local proof (python venv, 3 files): p49_work_scope_test, p49_genie_scope_test, p50_unchecked_tab_test = 17 passed.
Live walk on my-gcp: NOT run. The row carries no live acceptance check of its own; REQ-224 / REQ-223 hold the earlier live PASS rows. Not claimed as a live PASS.
Created: nothing (no App, job, alert, dashboard or Genie space). Node suites not run (REQ-1471 hold).

D-SCOPE2 FIXED-ON-DEV cbd61fded tests: 17 passed locally; live walk not run
DONE cbd61fded
