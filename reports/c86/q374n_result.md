# q374n: REQ-374 (High)
On dev: Discover drops or flags a use case whose measure or price driver holds one value (COLUMN_HAS_TWO_VALUES, inspire_lib.py 14225, 43710); the App names the data fact (inspire_note_value_fact); the training-read check fires for every model-fitting family (implement_training_read_checked, 21843). Missing: no code. The earlier branch scratch/c98_q374 reached the same finding and is not on dev.
REQ-374 PASS (unit) origin/dev 86ad7a2fa: app/agent/tests/unit/v154_req357_value_facts_test.py 25 passed (python3 venv, pytest 10.5s); the test was added with the fix in 5023844ca / c433ec946.
REQ-374 1440x900 NOT-WALKED no screenshot: the row is Discover LLM-judge behaviour on a constant-price table, not a screen; the judge's proposal is non-deterministic and no walk script exists in app/scripts/live_walk. The deterministic drop, flag and training-read logic is proven by the test above with the judge answer fixed.
REQ-374 1280x800 NOT-WALKED same reason as 1440x900.
No App, job, alert, dashboard or Genie space created; nothing to delete (D-33). Lines added/removed (src, tests): 0/0.
DONE c17d276ca
