# c112pyr2 (REQ-0048)
Merge: origin/dev 125d413f3 + origin/scratch/c98_c111ci2pyr1 (cb1351e6c); conflict in app/agent/tests/test_serverless_ci.py resolved keeping both sides' tests; 50 passed.
FIXED 4fb745c3b test_c47_cuj_c_o06 polluter app/agent/tests/unit/rc7_fix_tags_test.py::test_a_publish_with_no_preview_in_this_run_still_names_its_assets_on_the_build_job leaked ns["implement_app_models"]=lambda: [] (set by v140 _inspire on the shared cached namespace via the file's own ns fixture; conftest restore only covered tests requesting agent_ns). Fix: conftest _restore_shared_agent_ns restores all cached namespaces. Guard: v221_shared_ns_isolation_test own-ns pair (failed before, passes after).
Verified locally: rc7_fix_tags+rc7_value_ledger+v162 39 passed; req243+req353+v162 33 passed; req413+v140+v162 553 passed. Not run: full shard 8/10 (GitHub CI on this branch).
OPEN other red python tests: the newest finished dev CI run read (50561695298, 00:52Z) failed python unit 7/10 and 9/10, which the merged c111 fix (cb1351e6c) targets; shard 8/10 was not in it. Newer dev runs are still pending/in progress. rc7p_work_postgres_test.py fails to collect in my local venv (missing dependency; not investigated, passes on CI).
No Apps, jobs, alerts, dashboards or Genie spaces created.
DONE 8d3f816bb
