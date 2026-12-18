# o1427b result (REQ-1427, REQ-1467)
Root cause (REQ-1427): the run turns the guard's ValueError into the repair's failure text with inspire_redact_text, which hid the guard's own contract examples as 'a data value' ("such as 'a data value'" in all four runs), so the repair never saw the {name:format} or greatest( ) shape and rebuilt the same miss. Also the repeat check compared the frame line and row count, which move on each rebuild.
Fix: INSPIRE_CONTRACT_EXAMPLES kept by _redact_code_value (inspire_lib.py REDACT_SOURCE, result_history.txt); implement_repeat_key ignores the frame clause and row counts (repeat stop site: implement_repeated_rebuild call in inspire_lib.py near "repeated": True).
REQ-1427 LOCAL fail-first test app/agent/tests/unit/v1427_contract_text_test.py: 5 of 6 fail before, 6/6 pass after; with v1467_acceptance_contract_test.py and a05_result_history_asset_test.py 14 passed; noCompanyNames 11/11; notebook copies identical (5,902,457 bytes); bundle leaves no diff. Live run NOT yet done.
REQ-1467 LOCAL 07f803c4b carried unchanged, 5/5 pass; live NOT yet done.
WAITING release build and install of this branch on my-aws, then one use case to readiness
