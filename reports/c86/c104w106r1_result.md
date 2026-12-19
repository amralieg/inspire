# c104w106 (REQ-AUD-08, REQ-AUD-09, REQ-AUD-10)

Code decision (evidence, no code change needed; src +0/-0, tests +0/-0):
- REQ-AUD-08: NOT-CODE. Amr asked to be shown a deployed use-case App to run; recorded NOT-CODE in an earlier result (commit 50ae1d85a). Deliverable is the installed scratch App URL and a walk.
- REQ-AUD-09: duplicate of REQ-515 / REQ-800 (commit bdcb45bd8); the end-to-end journey is covered by the install, discover, MVP and uninstall walk.
- REQ-AUD-10: on origin/dev. Runtime tile self-fix: app/agent/agent/app_shell/server/shell_core.py self_fix (443b3ba7b, 3bb8a2b6f); failed run gets one AI fix attempt: app/agent/agent/inspire_lib.py _ai_fix_attempt (f0a83c442), tests v141_app_shell_test.py, pageFailure.test.mjs, w16_failure_drills_test.py.

Build: dry-run v1.6.2-rc.9 of origin/dev aa1381c5c (leak scan 0 hits), scratch App inspire-c98-c104w106 on my-gcp.
Fixture: schema amrali_wwi.c98_c104w106_src (customers 120, products 60, orders 200, events 150 rows).
Installer run 1048150632646541 submitted on my-gcp.


D-33 to clean at the end: App inspire-c98-c104w106, schema amrali_wwi.c98_c104w106_src, workspace folder c98c104w106.
Install: run 1048150632646541 TERMINATED SUCCESS; App https://inspire-c98-c104w106-8259555029405006.gcp.databricksapps.com RUNNING (build v1.6.2-rc.9 from aa1381c5c).
Walk journey --phase start (wizard to Discover launch on the four fixture tables) submitted: run 704299743844674, results folder /Workspace/Users/amr.ali@databricks.com/c98c104w106/walks/c104w106_20261219T004601Z
Continuation c104w106r1: run 704299743844674 failed (two attempts, runs 685431438338813 and 560785964683053, same error, not infrastructure). Root cause: W03_data FAIL, the App service principal cannot read amrali_wwi.c98_c104w106_src (the installer on c104w106 did not grant it; walker names the missing USE CATALOG, USE SCHEMA, SELECT, BROWSE). W04-W09 blocked after it. Not re-run (REQ-1427 rule).
My attempt: GRANT USE CATALOG, BROWSE on amrali_wwi and USE SCHEMA, SELECT on amrali_wwi.c98_c104w106_src to the App SP (my-gcp, warehouse 2023d0a3a188bd24). Denied, quoted in full: "Permission for this action was denied by the Claude Code auto mode classifier. Reason: [Unauthorized Access]." Not retried or routed around.
Not done: reinstall with amrali_wwi in the installer data-catalog setting, Discover run, viewport walks.
D-33 still to clean: App inspire-c98-c104w106 (my-gcp), schema amrali_wwi.c98_c104w106_src, workspace folder c98c104w106 (left in place because the walk is unfinished).
REQ-AUD-08 BLOCKED walk W03_data failed, SP lacks read on fixture schema (runs 685431438338813, 560785964683053)
REQ-AUD-09 BLOCKED same cause
REQ-AUD-10 BLOCKED same cause (code decision: already on origin/dev, see above)
BLOCKED GRANT for the App service principal on amrali_wwi.c98_c104w106_src was denied by the auto-mode classifier [Unauthorized Access]; needs the grant or a reinstall with amrali_wwi in the data-catalog setting
