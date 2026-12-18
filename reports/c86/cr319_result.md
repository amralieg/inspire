REQ-319 ALREADY-ON-DEV 13275e3df: definition inspire_group_one_value_held is at app/agent/agent/app_shell/result_history.txt:1455 (inlined into the generated notebook); fail-first tests on dev: r43_generated_grouping_test.py, a10_ports_test.py (test_b3 = every called inspire_* helper is defined in the inlined source), v221_group_columns_stable_test.py. Run: 13 passed. Red check: with the definition renamed away, r43 + a10 give 6 failed, 3 passed; restored, all green.
REQ-319 NOT-WALKED: no code change, no live proof needed.
Closing grep: grep -rn "inspire_group_one_value_held" app (one def, callers + tests only).
No new app commit; no apps/jobs created.
DONE 3b606ed05
