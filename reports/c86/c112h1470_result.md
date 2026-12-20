REQ-1470 ON-DEV: 974c21edc test app/agent/tests/unit/v215_outcome_contract_test.py::test_a_notebook_that_writes_value_at_stake_without_the_formula_is_refused_before_any_run, ::test_the_cell_check_hands_genie_the_missing_formula, ::test_a_notebook_whose_run_stopped_with_outcome_missing_is_not_launched_again_unchanged pass (3 passed on origin/dev, local venv)
Guard coverage: must-fail (no formula, empty/None/no-amount formula refused; a stopped-with-InspireOutcomeMissing notebook is not relaunched unchanged) and must-keep (formula present at top or bottom, no value_at_stake write, computed formula, edited notebook runs again).
Lines added and removed: src 0/0, tests 0/0 (no code change; result file only).
Live walk: the row's live acceptance (App-built anomaly notebook, no repeated FAILED runs) needs a coordinator walk after merge; no App created or deleted, no serverless run submitted.
DONE_PLACEHOLDER
