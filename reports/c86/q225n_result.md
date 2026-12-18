# q225n: REQ-225 (High)

State: REQ-225 is a failure list from the Python suite on 56e8356c1 (22 failures: v172 x11, v168, v179, v162, v164, v166 x2, v146, v148 x2, v218 x2). It has no UI, so there is nothing to walk. The earlier q225 result (c98_q225, 76ae26bd3) sampled 53 tests only. This run covers every named gate file.
On dev: the code fixes for the named gates. Missing: no code. No code change made. The only proof still missing is the full serverless suite run, which the coordinator runs.

REQ-225 1440x900 NOT-WALKABLE no UI surface; no screenshot exists. Evidence below replaces it.
REQ-225 1280x800 NOT-WALKABLE same reason.
REQ-225 PASS evidence: on origin/dev 86ad7a2fa, all 76 test files for v146, v148, v162, v164, v166, v168, v172, v179, v218 (tests/unit), run locally in batches of 3 files, pytest 9.2.0, deps as in app/agent/requirements.txt (sqlglot==30.11.0): 2131 collected, 2129 passed on first full pass, 0 real failures. The 2 first-pass failures were local setup only (PyYAML missing; sqlglot 30.40.0 instead of the pinned 30.11.0). Both pass after the fix: v166_run_facts_test + v146_lakebase_build_test + v172_app_kpi_previous_run_test: 201 passed, 13 skipped. No App, job, alert, dashboard or Genie space created. Local run is not the serverless proof: the full suite on serverless is left to the coordinator.

DONE 86ad7a2fa
