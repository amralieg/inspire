# xreq225: REQ-225 (High)

Row: Python suite failure list (22 failures on 56e8356c1). No UI surface.
Re-ran all 77 gate files (v146, v148, v162, v164, v166, v168, v172, v179, v218; tests/unit) on origin/dev 3814bbfd0, batches of 3, pytest 9.2.0, sqlglot 30.11.0.
Result on dev: every batch passed except one real failure: v166_names_bound_once_test (3 of 3 runs): `_implement_widget_read` and `_implement_group_by_substitutes` were each defined twice (identical copies, a merge duplicate) in inspire_lib.py and in dbx_inspire_ai_agent.ipynb (REQ-329 / REQ-396 code).
Fix: delete the second identical copy of both functions in app/agent/agent/inspire_lib.py and app/agent/agent/dbx_inspire_ai_agent.ipynb; bundle-agent-notebook regenerated app/inspire_lib.py and app/dbx_inspire_ai_agent.ipynb (cmp ok, no further diff).
Closing grep: `grep -c "^def _implement_widget_read\|^def _implement_group_by_substitutes" app/agent/agent/inspire_lib.py` = 2 (one each); the ipynb has one `def` line of each. The existing test v166_names_bound_once_test (unchanged) fails before the fix and passes after: it is the fail-first test, no assertion touched.
After: v166_names_bound_once_test + r47_req396_threshold_pin_test + req353_status_placeholder_test = 36 passed; node noCompanyNames.test.js 11/11 pass.
Lines: src 0 added, 128 removed across 4 files (2 sources, 2 bundled copies; 32 per source copy); tests 0/0.
No App, job, alert, dashboard or Genie space created. Only local pytest; no serverless run (node CI hold respected; GitHub CI for the node suites is the coordinator's).

REQ-225 FIXED scratch/c98_xreq225 COMMIT_SHA NOT-WALKABLE (no UI): test evidence above
DONE COMMIT_SHA
