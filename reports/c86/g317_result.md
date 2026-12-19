# g317: REQ-317
Step 1: origin/dev cbd61fded already satisfies the row; no code change. Of the three earlier findings (45 failures from a venv without numpy, sqlglot, jsonschema; q317n/q317s/xreq317 named files green on dev), the one real product defect was rule R149 naming the removed FAMILY_F_SHORTFALL_GUIDANCE. That landed on dev as d69eee3a9 (REQ-277). Closing grep: git grep FAMILY_F_SHORTFALL origin/dev finds only the v198 assertion that the name stays out of source.
Check on dev cbd61fded (fresh venv, app/agent/requirements.txt + pytest + jsonschema): tests/unit/v130_outputs_test.py::test_v130_rules_name_code_that_exists 1 passed in 35.12s (the test that failed before the R149 fix).
REQ-317 NOT-WALKABLE test-only row, no UI surface; no App installed, no screenshots.
Superseded branch scratch/c98_h317r2 carries the same R149 fix as 912c59532; not needed, dev has d69eee3a9.
Lines added/removed: src 0/0, tests 0/0.
Created: no App, job, alert, dashboard, Genie space or schema. Local venv and clone only.
REQ-317 PASS cbd61fded dev already has the fix (d69eee3a9); v130 rules-name-code test passes; NOT-WALKABLE
DONE bfc959111
