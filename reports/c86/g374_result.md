# g374: REQ-374 (High)
REQ-374 PASS origin/dev cbd61fded already satisfies the row, no new code: Discover drops or flags a use case whose measure or driver holds one value (COLUMN_HAS_TWO_VALUES, inspire_lib.py:14008, 43544, 43552, 59051); the training-read check fires for model-fitting notebooks (implement_training_read_checked, inspire_lib.py:21626); fix landed with test app/agent/tests/unit/v154_req357_value_facts_test.py (commits 5023844ca, c433ec946). Re-run here: 25 passed (pytest, 8.5s).
REQ-374 NOT-WALKABLE the row is Discover LLM-judge behaviour on a constant-price table, not a screen; the judge proposal is non-deterministic and no walk script exists in app/scripts/live_walk. The deterministic drop, flag and training-read logic is proven by the unit test with the judge answer fixed. Same finding as scratch/c98_q374n (c17d276ca).
No App, job, alert, dashboard or Genie space created; nothing to delete (D-33). Lines added/removed (src, tests): 0/0.
DONE 5576048b5
