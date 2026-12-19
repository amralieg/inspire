# cr317d: REQ-317
REQ-317 ALREADY-ON-DEV 6e18ce464: all 12 files named in the row pass; no code change. The 45 failures + 3 errors came from a venv without the app/agent/requirements.txt dependencies (numpy, sqlglot), not from code. Earlier builders q317s (b8391daab) and q317n (1a73cf3a0) found the same.
Evidence (fresh venv from app/agent/requirements.txt + pytest, batches of 3 files): v142_scd = 62 passed; v142_merge + v142_look + v130_genie_run_controls = 116 passed; v120_elite_verification + v130_frozen_pool_gate + v130_reference_notebooks = 55 passed; v109_genie_instruction_crispness + v109_hallucination_validator + v207_unreliable_app = 23 passed; all other v161/v172/v198/v207 files = 731 passed, 1 skipped, 0 failed.
Existing tests cover the row; no new test added (no code changed, nothing red on any commit). Full suite on serverless stays the coordinator's run.
REQ-317 1440x900 NOT-WALKED (test-only row, no UI surface)
REQ-317 1280x800 NOT-WALKED (same)
Created and left behind: no App, job, alert, dashboard, Genie space or schema. Local venv and clone only.
DONE 7032b2847
