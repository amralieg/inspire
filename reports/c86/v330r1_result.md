# v330 result (REQ-330)

REQ-330 BLOCKED-ON-RUN build v1.6.2-rc.9 dry-run from origin/dev 56d14ea0e: installer run 918640173660148 on my-gcp into existing scratch App inspire-c98-c105r645 (catalog c98_wk8_inst); install submitted, walk (Copy button clipboard text, scrollable statement box in the permission dialog, 1440x900 and 1280x800) not yet done.
No App, job, alert, dashboard or Genie space created by this session (D-33: the reused App is not deleted).


REQ-330 FIX run 918640173660148 (my-gcp) failed in step_create_app_and_find_sp: the workspace is at its 100-App limit, and the Apps API then refuses the create of an App that already exists with "reached the maximum limit" instead of 409, so the installer never reused the App. Fixed at the root (_app_already_there: on the limit message, GET the App and reuse it); fail-first test test_an_existing_app_is_reused_when_the_workspace_is_at_its_app_limit (test_setup, 141 pass). Rebuilding and reinstalling on my-gcp (the App exists only there; my-aws is also at 100 Apps).
Build v1.6.2-rc.9 dry-run from branch scratch/c98_v330r1 at 55ac78a75 (leak scan 0 hits); installer run 1119881072086278 submitted on my-gcp into App inspire-c98-c105r645 (the fix lets it reuse the existing App at the 100-App limit). Walk not yet done. D-33: no App, job, alert, dashboard or Genie space created by this session (the reused App is not deleted).

WAITING 1119881072086278 my-gcp when the run succeeds: check the served asset hash against the build, then walk the permission dialog at 1440x900 and 1280x800 (Copy button clipboard text, scrollable statement box), write shots to reports/c86/shots/REQ-330_<viewport>.png, record REQ-330 PASS/FAIL; on failure read the output with a Haiku subagent, fix at the root with a fail-first test
