# genie1fix result (branch scratch/c98_genie1fix from origin/dev)
REQ-1454 PASS code fix: round 36 sentence restored byte for byte in GENIE_SQL_NESTING_RULE, SUM-BOOL clause now its own sentence after it; v130 test_round_36 red before (reproduced), green after; test_c98_outcome.py + new tests/unit/c98_genie_sum_bool_order_test.py green (fails before, passes after); commit 72decca504c59fd7228cf5a5d05c6dfacb84ffb6
REQ-1396 PASS notebooks regenerated (gen_notebooks.py write, bundle-agent-notebook.mjs no diff after); both dbx_inspire_ai_agent.ipynb copies cmp-identical, 5,905,137 B (<6,000,000); noCompanyNames 11/11 pass
Closing grep (git grep "F.sum(condition)"): only 4 hits, all the new sentence, in app/inspire_lib.py, app/agent/agent/inspire_lib.py and the two dbx_inspire_ai_agent.ipynb copies; GENIE_SQL_NESTING_RULE appears in no other source copy (rules csv and test only name it).
NOT DONE / notes: 32 numpy/pandas-missing failures in v130/v206 local venv are identical before and after (env, not this change); embed.py write (app shell) not run here (npm unavailable to subprocess; shell sources unchanged); full CI on serverless is the coordinator's. No Databricks assets created (D-33 n/a).
Lines: src +3/-3 per copy (rule), tests +14/-0.
DONE 8d4f2ec88995df06509412cf27ef778e28c90763
