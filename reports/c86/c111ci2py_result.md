# c111ci2py: python unit shards 7/10, 8/10, 9/10 red on dev (REQ-0048)

Source run: 50549568923 (dev 4490d0130). Base: a415b6374.

- v210_release_tools_test (5 cases: test_an_install_that_failed_exits_non_zero_and_names_why x4, test_an_install_that_worked_and_skips_the_wizard_exits_zero) FIXED: rc_install.run_install used `key` that only main defined (NameError for every install) and the REQ-1479 app guard queried w.apps in the verify stage, which creates no App; key moved into run_install, guard only on stage "all".
- test_serverless_ci::test_a_required_file_dropped_for_an_unimportable_module_is_an_error_not_a_green_run FIXED: dropped_error kept only the last 1500 chars, so a long Python 3.14 abort trace cut "rc=-6 signal=SIGABRT" off; head 200 + tail 1300 now. New test test_a_long_abort_trace_does_not_push_the_signal_name_out_of_the_dropped_error fails before, passes after.
- reports_catalog_literal_test::test_tracked_reports_name_no_real_catalog: FIXED a415b6374 (report folders off the root); CI run 50558170512 on a415b6374 no longer fails it (shard 9 has 1 failure, the serverless_ci test above, fixed here).
- v162_app_warehouse_test::test_c47_cuj_c_o06_...: OPEN, passes in isolation and with its shard neighbours; only failed inside shard 8 on CI. Still the only failure of shard 8 on dev a415b6374 (run 50558170512). Not reproduced locally (3-file limit); shard order dependence on shared agent state suspected. Needs the full shard 8 run on GitHub CI of this branch.
BLOCKED v162 test_c47_cuj_c_o06 fails only inside CI shard 8 and does not reproduce within the 3-file local limit; needs a GitHub CI run of this branch to confirm the other fixes and bisect
