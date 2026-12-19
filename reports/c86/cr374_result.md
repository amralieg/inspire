# cr374d: REQ-374 (Critical)
REQ-374 ALREADY-ON-DEV 6e18ce464 app/agent/tests/unit/v154_req357_value_facts_test.py 25 passed, 0 failed (pytest, python3 venv, 6.2s, run this session on origin/dev 6e18ce464)
REQ-374 ON-DEV: Discover drops or flags a use case whose measure or price driver holds one value (COLUMN_HAS_TWO_VALUES, inspire_lib.py INSPIRE_ASSUMPTION_RULES); the App names the data fact (value-fact prompt, test 1); the training-read check fires for every model-fitting family (implement_training_read_checked, tests 2-4). Must-fail cases: drop on a single-value measure and single-price driver (tests 5, 7); must-keep: varying measure and driver (tests 6, 8), personal signal columns never counted (test 9). Fix and test came with 5023844ca / c433ec946; no new test needed, the existing tests already cover the row.
REQ-374 1440x900 NOT-WALKED no screenshot: Discover LLM-judge behaviour on a constant-price table, not a screen; no walk script exists; the judge answer is fixed in the unit tests.
REQ-374 1280x800 NOT-WALKED same reason.
APP: none (no code commit; lines added/removed src 0, tests 0). No App, job, alert, dashboard or Genie space created; nothing to delete (D-33).
DONE PLACEHOLDER
