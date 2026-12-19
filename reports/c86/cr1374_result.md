REQ-1374 ON-DEV: fix 299c7e63a (C66-DOCS-EXPORT404, Discover cleanup keeps docs_<session id> folders of other runs) is on origin/dev febd13410; test app/agent/tests/unit/v154_mvp_folder_test.py::test_discover_keeps_the_documents_the_app_saved_for_other_runs_in_its_folder: 56 passed on dev; with only the fix hunks of 299c7e63a reverted (inspire_lib.py and the agent notebook) it FAILS ("the whole business folder is never wiped while it holds a run's saved documents"), so red before, green after.
Closing grep: recursive workspace deletes in app/agent/agent/inspire_lib.py are only lines 38395 and 38398, both inside _discover_clean_output, the fixed site; no other site.
Live proof: prior walk R03 PASS at both viewports (ledger row, harness fix 2da8a10c1); not re-walked here (NOT-WALKED, no code change, no Preview/Readiness/MVP step allowed by HARD STOP).
No code change: no APP commit. Created nothing to clean up (no App, job, alert, dashboard or Genie space).
DONE PLACEHOLDER
