REQ-1475 ON-DEV: 6664814b1 (merged 238e8e82f) test app/agent/tests/test_serverless_ci.py::test_a_test_file_that_only_names_the_module_in_a_string_is_kept pass (must-keep string case; must-fail: import/from/importorskip files are dropped in the same test)
Added guard: test_the_real_v140_implement_test_file_survives_the_psycopg_drop runs drop_mentioning on the real file: kept. Local run of test_serverless_ci.py all pass.
Lines: src +0 -0, tests +7 -0. No live walk needed (CI runner script only). No Apps/jobs created.
DONE afac90cf2
