# a1473uc (REQ-1473): use-case runs stopped without writing their outcome

Root cause of all three classes: Genie built a bad notebook, and the run-time guard in the notebook or shell rightly refused it, but only at
the end of the run, after every step had run. The guards are unchanged. The gate that reads the cells after each Genie round
(`_implement_cell_problems`) now sends each notebook back before the first run, with a plain message.

Run outputs read: my-uae runs 1022770654766181, 689740793921415, 770647632746247 and my-aws run 741079012113551 (job run 159784907000967).
The notebooks were regenerated after these runs (modified 04:28Z and 04:29Z, runs 03:53Z and 04:08Z), so the failing sources are inferred
from the error, the stack and the rule text, not read.

| Class | Root cause | Fix (app/agent/agent/inspire_lib.py) |
|---|---|---|
| 1 not_applicable=max_mase, denominator not recorded | notebook lists the criterion but never calls inspire_record_denominator('naive_error', n) | implement_not_applicable_problems |
| 2 no VALUE_AT_STAKE_FORMULA | notebook writes value_at_stake with no top-level formula | implement_value_formula_problems (reuses the write-time sentence) |
| 3 Leakage guard failed | rows frame (rowsBetween(.., -1)) also reads same-date rows; the notebook's own check is right | implement_prior_window_problems (range frame on the date as a day number; one row per key and date is exempt) |

Lines: src +87 -0 (inspire_lib.py; regenerated notebook copies not counted), tests +132 -0 (app/agent/tests/test_req1473_outcome.py).
Tests: new file 27 passed on this branch; 25 failed, 2 passed (the must-keep run-time guard cases) on origin/dev code.
Closing grep: the three checks are the only generator-side gates for these classes; the run-time guards (inspire_apply_denominators, inspire_value_formula) are unchanged.
