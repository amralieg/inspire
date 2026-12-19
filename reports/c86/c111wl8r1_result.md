# c111wl8 result (REQ-1482, REQ-1483, REQ-1484, REQ-1485, REQ-1394, REQ-1406, REQ-1408)
Build: dry-run v1.6.2-rc.9 of origin/dev e0aa876eb (leak scan 0 hits), built asset hash index-DrybXam6.js, installer run 941583752623881 on my-aws onto the existing App inspire-c98-q670 (no App created or deleted).
Local tests on e0aa876eb (venv pytest, 3 files): test_req1485_generated_notebook_runs.py, a07_run_plan_test.py, rc2_fix_genie_grouping_test.py: 28 passed, 1 skipped.
Continuation c111wl8r1: installer run 941583752623881 TERMINATED SUCCESS on my-aws; App inspire-c98-q670 RUNNING, deployment SUCCEEDED, no App created or deleted.
HASH PASS build e0aa876eb App https://inspire-c98-q670-7474654331476930.aws.databricksapps.com hash served index-DrybXam6.js = built index-DrybXam6.js viewports 1440x900 (HASH_desktop) and 1280x800 (HASH_laptop), 0 console errors, 0 page errors, 0 4xx/5xx; serverless walk run 246303334059634 on my-aws, shots HASH_desktop.png and HASH_laptop.png in the walk folder.
Local tests on e0aa876eb (3 files, venv pytest): r48_set_aside_test.py, test_req1485_generated_notebook_runs.py, a07_run_plan_test.py: 27 passed, 1 skipped (earlier builder: 1485, a07, rc2_fix_genie_grouping: 28 passed, 1 skipped). Serverless py CI could not be submitted: serverless_ci.py fails uploading the repo snapshot, "File size imported is (55126647 bytes), exceeded max size (52428800 bytes)" (tooling issue, not fixed here).
REQ-1482 NOT-WALKABLE no UI surface (generated use-case notebook group_by check runs inside a Discover/Build job). Fix on dev febd13410, in build e0aa876eb; evidence test_req1485_generated_notebook_runs.py and a07_run_plan_test.py passed.
REQ-1483 NOT-WALKABLE same: inspire_record_denominator None handling runs inside generated notebooks; fix febd13410; test files above passed.
REQ-1484 NOT-WALKABLE same: run plan rejection is raised in the agent before a run; fix febd13410; a07_run_plan_test.py passed.
REQ-1485 NOT-WALKABLE same: generated code must parse and run; test_req1485_generated_notebook_runs.py passed.
REQ-1394 NOT-WALKABLE no UI surface (reason shows only when every page of a built App is set aside); r48_set_aside_test.py passed on e0aa876eb; hz13 evidence run 902860737296471 on 77dfb95875.
REQ-1408 NOT-WALKABLE same evidence as REQ-1394.
REQ-1406 NOT-RUN time to first use case needs a Discover run of about 20 min over a fixture schema; the fixture catalog earlier walks used does not exist on my-aws (Error: Catalog 'amrali_wwi' does not exist) and no source tables are available to submit journey.mjs --ttfuc; no code change made.
Created and deleted: none (no App, job, alert, dashboard or Genie space created).
BLOCKED REQ-1406 needs a fixture catalog and schema on my-aws (Catalog 'amrali_wwi' does not exist) plus a 20 min Discover run; other rows reported above
