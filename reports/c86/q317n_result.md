# q317n: REQ-317
Already on dev (86ad7a2fa): no code change needed. Earlier result q317s (DONE b8391daab) found the 45 failures came from a venv without numpy and sqlglot. Missing: nothing in code.
REQ-317 1440x900 NOT-WALKABLE (test-only row, no UI surface; no App installed, so no screenshot)
REQ-317 1280x800 NOT-WALKABLE (same)
REQ-317 PASS evidence: origin/dev 86ad7a2fa, venv from app/agent/requirements.txt (+pytest), batches of 3 files: v142_scd, v142_merge, v142_look = 150 passed; v130_genie_run_controls, v120_elite_verification, v130_frozen_pool_gate = 79 passed; v130_reference_notebooks, v109_genie_instruction_crispness, v109_hallucination_validator = 22 passed; all 34 v161/v172/v198/v207 files = 735 passed, 1 skipped, 0 failed. The full suite on serverless stays the coordinator's run.
Created and left behind: no App, job, alert, dashboard, Genie space or schema. Local venv and clone only.
DONE 1a73cf3a0
