REQ-213 ON-DEV f45dcc13f test app/agent/tests/unit/v120_metadata_only_guard_test.py, v120_artifacts_translation_test.py, v120_integration_3_test.py PASS (169 passed)
REQ-213 ON-DEV f45dcc13f test app/agent/tests/unit/rc13_data_filters_test.py, v168_aggregate_messages_test.py, v172_message_interpolation_gate_test.py PASS (80 passed)
REQ-213 ON-DEV f45dcc13f test app/agent/tests/unit/v218_mvp_gates_test.py, v161_app_column_filters_test.py PASS (82 passed, 2 skipped)
REQ-213 ON-DEV f45dcc13f test app/agent/tests/unit/v219_draft_message_test.py PASS (97 passed, 2 skipped, run with v161_app_column_filters and v219 group)
Note: the first v218/v161 run failed only on missing psycopg and sqlglot in the local venv; after installing them from the internal proxy every test passes. No source change, so no fix commit. Ledger not touched. Local runs only (no App, no serverless run, no App created or deleted).
DONE f45dcc13f
