# devp01r1 result (continues devp01; build under test origin/dev e32c4d1626f17b43967e56161967f394d1533fca, profile my-gcp; fix commit e7d8ed643b159212e818dae4a5d90d1c51062cbe)
Runs read with a Haiku subagent. py 439431544475439: "462 passed in 785.39s", 0 failed (whole suite; per-file counts beyond v218 12 and v296 10 were not in the 26-line output excerpt, all named files exist under app/agent/tests/unit). installer 908268558318121: "35 passed in 1.96s", 0 failed (test_release.py 24 PASSED lines visible). backend 876816156988900: FAILED in 23s, 0 pass / 1 fail, "Error: Cannot find module 'express'" (MODULE_NOT_FOUND from backend/test/support/implementApp.js): product CI-runner bug, not infrastructure.
Root cause: serverless_ci_runner.py ran no npm ci for the backend suite and express lives in app/backend/package.json. Fix: NODE_INSTALL_DIRS (backend installs app/backend); test_serverless_ci.py::test_backend_suite_installs_the_dependencies_its_tests_require fails before (1 failed, 21 passed) and passes after (22 passed), commit e7d8ed643. Only site: the one npm ci block (grep use != "backend" now gone).
No App, schema, job or folder created (D-33: nothing to clean).
REQ-067 TESTS-PASS 439431544475439 (462 passed, 0 failed; money_currency_split, v147, v218, v296, v120), walk at final build
REQ-071 PASS 439431544475439 + 908268558318121 (py 462 passed 0 failed; installer 35 passed 0 failed; leak_scan_ci, dist_leak_shape, ledger_leak_gate, test_release.py)
REQ-076 PASS 439431544475439 (462 passed 0 failed; rc14_documents, rc7_catalog_json, rc7_fix_docs, v211)
REQ-079 PASS 439431544475439 (462 passed 0 failed; v192_job_asset_tags)
REQ-048 pending 439431544475439 (py part, 0 failed) + backend rerun 387990932303677 on my-adp at fix commit e7d8ed643
WAITING 387990932303677 my-adp read its output with a Haiku subagent; w68bAccessSweepLakebase.test.js pass count decides REQ-048 PASS or FAIL, then append the row, push, report DONE
