# c112h1484 result (REQ-1484, High)

REQ-1484 ON-DEV: 69a66e7d8 test app/agent/tests/unit/a07_run_plan_test.py::test_match_plan_with_a_typed_business_name_and_no_tables_is_usable pass
Must-keep guard: a07_run_plan_test.py::test_discover_plan_still_needs_one_word_domain_and_a_table (planted bad input, a multi-word domain or empty core_tables on a Discover plan, is still refused) pass.
Evidence: on origin/dev 84d185847, `pytest tests/unit/a07_run_plan_test.py` = 15 passed, 1 skipped (jsonschema not installed locally, unrelated). With app/agent/agent and the four app/ copies reverted to 69a66e7d8^, the Match test FAILS and the Discover guard passes, so the test catches the original rejection ('domain must be one word; core_tables ... at least one').
Closing grep: the message "domain must be one word" exists only in inspire_lib.py (app/ and app/agent/agent/ copies) and the test; one site, already fixed.
Lines added/removed: src 0/0, tests 0/0 (the existing fail-first tests already cover it; no code change needed).
Live walk: not needed to close; the coordinator's 1 h sweep for the failure class is the live check.
Cleanup: no Apps, jobs, alerts, dashboards or Genie spaces created.

DONE cc9285540
