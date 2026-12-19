# h374: REQ-374 (High)
Step 1: origin/dev 85941850f already satisfies the row. The fix landed earlier (5023844ca, c433ec946): Discover drops or flags a use case whose measure or driver holds one value (COLUMN_HAS_TWO_VALUES in app/agent/agent/inspire_lib.py), the App names the data fact (inspire_note_value_fact), and the training-read check fires for model-fitting notebooks (implement_training_read_checked). No code change needed; branch carries only this result file. Earlier branch scratch/c98_q374n reached the same finding.
Test re-run today on origin/dev: app/agent/tests/unit/v154_req357_value_facts_test.py 25 passed (8.1s, fresh venv with pytest).
REQ-374 NOT-WALKABLE scratch/c98_h374 85941850f the row is Discover LLM-judge behaviour on a constant-price table, not a screen; the judge's proposal is non-deterministic and no live-walk script exists. The drop, flag and training-read logic is proven by the 25 passing tests with the judge answer fixed. No 1440x900 or 1280x800 screenshots taken.
No App, job, alert, dashboard or Genie space created; nothing to delete (D-33). Lines added/removed (src, tests): 0/0.
DONE 1568db159
