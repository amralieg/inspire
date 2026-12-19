# devp01 result (build under test: origin/dev e32c4d1626f17b43967e56161967f394d1533fca, profile my-gcp)
Runs submitted via app/scripts/serverless_ci.py, none created an App, schema or folder to delete (D-33: nothing to clean).
- py run 439431544475439: covers REQ-048 (c47pin_req048/045/062), REQ-067 (money_currency_split, v147, v218 x3, v296, v120), REQ-071 (leak_scan_ci, dist_leak_shape, ledger_leak_gate), REQ-076 (rc14_documents, rc7_catalog_json, rc7_fix_docs, v211), REQ-079 (v192_job_asset_tags)
- installer run 908268558318121: REQ-071 (test_release.py)
- backend run 876816156988900: REQ-048 (w68bAccessSweepLakebase.test.js)
REQ-048 pending 439431544475439 + 876816156988900
REQ-067 pending 439431544475439 (screen rows: TESTS-PASS only, walk at final build)
REQ-071 pending 439431544475439 + 908268558318121
REQ-076 pending 439431544475439
REQ-079 pending 439431544475439
WAITING 439431544475439 my-gcp read the three runs (py 439431544475439, installer 908268558318121, backend 876816156988900) with a Haiku subagent, record raw pass counts per REQ, fix any FAIL with a fail-first test, push
