Root cause: the 12 failures are an environment gap, not a product regression or a stale test. The test env lacked sqlglot (pinned 30.11.0 in app/agent/requirements.txt and installed by .github/workflows/ci.yml). shell_pg._parsed returns None without it, so page_sources writes no tables or columns, so topic_by_rule has no scope. With sqlglot==30.11.0 installed: 41 passed. Uninstalled again: the same 12 fail. No code or test changed.
Run: python -m pytest -q -p no:cacheprovider --timeout=600 app/agent/tests/unit/rc2_ask_scope_test.py on origin/dev 6b630852a (newer than 5a3cdfd51).
test_a_question_the_scoped_columns_answer_is_related_by_rule_without_the_model[Which PASS fails without sqlglot (12 failed, 29 passed), passes with sqlglot==30.11.0 (41 passed); no code change
test_a_question_naming_a_table_outside_the_scope_is_refused_even_when_the_model_would_say_related[Which PASS fails without sqlglot (12 failed, 29 passed), passes with sqlglot==30.11.0 (41 passed); no code change
test_a_question_naming_a_table_outside_the_scope_is_refused_even_when_the_model_would_say_related[Which PASS fails without sqlglot (12 failed, 29 passed), passes with sqlglot==30.11.0 (41 passed); no code change
test_a_table_outside_the_scoped_tables_is_refused_by_rule PASS fails without sqlglot (12 failed, 29 passed), passes with sqlglot==30.11.0 (41 passed); no code change
test_req400_statistics_questions_over_use_case_tables_are_in_scope[what PASS fails without sqlglot (12 failed, 29 passed), passes with sqlglot==30.11.0 (41 passed); no code change
test_req400_statistics_questions_over_use_case_tables_are_in_scope[What PASS fails without sqlglot (12 failed, 29 passed), passes with sqlglot==30.11.0 (41 passed); no code change
test_req400_statistics_questions_over_use_case_tables_are_in_scope[Show PASS fails without sqlglot (12 failed, 29 passed), passes with sqlglot==30.11.0 (41 passed); no code change
test_req400_statistics_questions_over_use_case_tables_are_in_scope[What PASS fails without sqlglot (12 failed, 29 passed), passes with sqlglot==30.11.0 (41 passed); no code change
test_req400_statistics_questions_over_use_case_tables_are_in_scope[What PASS fails without sqlglot (12 failed, 29 passed), passes with sqlglot==30.11.0 (41 passed); no code change
test_a_select_star_scope_holds_the_real_column_names_and_a_parsed_dataset_keeps_its_own PASS fails without sqlglot (12 failed, 29 passed), passes with sqlglot==30.11.0 (41 passed); no code change
test_a_failed_column_read_leaves_the_source_entry_unchanged[HttpError] PASS fails without sqlglot (12 failed, 29 passed), passes with sqlglot==30.11.0 (41 passed); no code change
test_a_failed_column_read_leaves_the_source_entry_unchanged[QueryError] PASS fails without sqlglot (12 failed, 29 passed), passes with sqlglot==30.11.0 (41 passed); no code change
Walks: none needed, no App, job or asset created. Closing grep: sqlglot is imported only inside shell_pg._parsed and inspire_lib.py, both guarded by ImportError; requirements.txt and ci.yml both declare it.
DONE 5bceb5f40b
