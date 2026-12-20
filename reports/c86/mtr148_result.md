# mtr148 merge train (REQ-1481, REQ-1482, REQ-1483, REQ-1484, REQ-1485)
Base: origin/dev fe8591650. Branch scratch/c98_mtr148, four merge commits in order.

g1469d MERGED 45faa449b (REQ-1482, REQ-1483, REQ-1481 formula; result FIXED a06feaa7c, run 23767595772633 TERMINATED SUCCESS on my-aws)
g1484 MERGED 9331d254b (REQ-1484; result DONE 69a66e7d8; only conflict was the INSPIRE_LIB_SHA256 pin line in the four notebooks, regenerated)
g1481 MERGED 3c63a11e0 (REQ-1481 AI_CATEGORIES; result FIXED a76c901cd, run 996349716483038 TERMINATED SUCCESS on my-aws)
g1485 MERGED 921def6fa (REQ-1485; result FIXED bde68a8c5, run 5662818449976 TERMINATED SUCCESS on my-aws; same pin-line conflict, regenerated)
LEFT-OUT: none

Tests (local, app/agent, pytest, no failures; none fail that passes on dev):
tests/unit/g1469d_generated_run_failures_test.py 5 passed, 0 failed
tests/unit/g1481_ai_categories_test.py 6 passed, 0 failed
tests/unit/a07_run_plan_test.py 16 passed, 0 failed (needs jsonschema)
tests/unit/c33_match_stage_test.py 7 passed, 0 failed
tests/test_req1485_generated_notebook_runs.py 5 passed, 0 failed
app/backend/test/noCompanyNames.test.js 11 passed, 0 failed

Notebook checks:
- embed.py write (app/agent) ran; web bundle rebuilt; app_shell.b64 already current
- INSPIRE_LIB_SHA256 pin in inspire_discover and inspire_generate (both copies) set to sha256 of merged inspire_lib.py
- bundle-agent-notebook.mjs leaves no diff; cmp of both dbx_inspire_ai_agent.ipynb copies identical
- ast.parse passes cell by cell for all six notebooks; dbx_inspire_ai_agent.ipynb 5,859,328 bytes (< 6,000,000)
- No tests edited.
Not run: node suites and frontend build (serverless CI hold; no UI change), the five High issues' live walks (out of scope for the merge).
Created and deleted: no Apps, jobs, alerts, dashboards or Genie spaces.
DONE 2c3ccabc5
