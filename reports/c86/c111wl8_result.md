# c111wl8 result (REQ-1482, REQ-1483, REQ-1484, REQ-1485, REQ-1394, REQ-1406, REQ-1408)
Build: dry-run v1.6.2-rc.9 of origin/dev e0aa876eb (leak scan 0 hits), built asset hash index-DrybXam6.js, installer run 941583752623881 on my-aws onto the existing App inspire-c98-q670 (no App created or deleted).
Local tests on e0aa876eb (venv pytest, 3 files): test_req1485_generated_notebook_runs.py, a07_run_plan_test.py, rc2_fix_genie_grouping_test.py: 28 passed, 1 skipped.
WAITING 941583752623881 my-aws installer run; next: databricks apps get inspire-c98-q670 (RUNNING), served hash vs index-DrybXam6.js, then hash walks at 1440x900 and 1280x800 and the per-row decisions
