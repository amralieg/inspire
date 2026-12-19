# v330 result (REQ-330)

REQ-330 BLOCKED-ON-RUN build v1.6.2-rc.9 dry-run from origin/dev 56d14ea0e: installer run 918640173660148 on my-gcp into existing scratch App inspire-c98-c105r645 (catalog c98_wk8_inst); install submitted, walk (Copy button clipboard text, scrollable statement box in the permission dialog, 1440x900 and 1280x800) not yet done.
No App, job, alert, dashboard or Genie space created by this session (D-33: the reused App is not deleted).


REQ-330 FIX run 918640173660148 (my-gcp) failed in step_create_app_and_find_sp: the workspace is at its 100-App limit, and the Apps API then refuses the create of an App that already exists with "reached the maximum limit" instead of 409, so the installer never reused the App. Fixed at the root (_app_already_there: on the limit message, GET the App and reuse it); fail-first test test_an_existing_app_is_reused_when_the_workspace_is_at_its_app_limit (test_setup, 141 pass). Rebuilding and reinstalling on my-gcp (the App exists only there; my-aws is also at 100 Apps).
Build v1.6.2-rc.9 dry-run from branch scratch/c98_v330r1 at 55ac78a75 (leak scan 0 hits); installer run 1119881072086278 submitted on my-gcp into App inspire-c98-c105r645 (the fix lets it reuse the existing App at the 100-App limit). Walk not yet done. D-33: no App, job, alert, dashboard or Genie space created by this session (the reused App is not deleted).

WAITING 1119881072086278 my-gcp when the run succeeds: check the served asset hash against the build, then walk the permission dialog at 1440x900 and 1280x800 (Copy button clipboard text, scrollable statement box), write shots to reports/c86/shots/REQ-330_<viewport>.png, record REQ-330 PASS/FAIL; on failure read the output with a Haiku subagent, fix at the root with a fail-first test

v330r2: installer run 1119881072086278 on my-gcp SUCCEEDED; App inspire-c98-c105r645 RUNNING, deployment SUCCEEDED. The brief's "Copy button clipboard text and scrollable statement box" is the permission dialog walk walk300_408.mjs (its REQ-300 row; the ledger REQ-330 text is about Ask Genie answers, walkask330.mjs needs an MVP App and stays NOT-WALKABLE on an installer-only App).
Fixture: schema c98_wk8_inst.c98_v330r2_src (customers, products, orders; to delete before DONE, D-33); App SP given USE SCHEMA, SELECT on it so the walk's hook can revoke it and open the dialog.
Walk submitted: run 905112434958941 on my-gcp, results /Workspace/Users/amr.ali@databricks.com/walks/v330r2_20261219T150408Z. Shots land as REQ-300_<viewport>.png; copy them as reports/c86/shots/REQ-330_<viewport>.png.
REQ-330 BLOCKED-ON-RUN walk 905112434958941 my-gcp not yet read; build v1.6.2-rc.9 dry-run from 55ac78a75.
WAITING 905112434958941 my-gcp when the run finishes: export the results folder, check the served asset hash (facts.assets) against the build, record REQ-330 PASS/FAIL from the REQ-300 rows (dialogOpen, copied text only GRANT lines, box overflow auto), copy shots to reports/c86/shots/REQ-330_<viewport>.png, then D-33 delete schema c98_wk8_inst.c98_v330r2_src and the walk results folder; on failure read walk.log with a Haiku subagent and fix at the root with a fail-first test
