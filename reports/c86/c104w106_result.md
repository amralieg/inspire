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
REQ-AUD-08 BLOCKED not yet walked: waiting on walk run 704299743844674
REQ-AUD-09 BLOCKED not yet walked: waiting on walk run 704299743844674
REQ-AUD-10 BLOCKED not yet walked: waiting on walk run 704299743844674
WAITING 704299743844674 my-gcp when it ends: read results.json (wizard skipped, Discover run id, console and 4xx/5xx, screenshots), export the folder, then WAITING on the Discover run, walk the rows at 1440x900 and 1280x800, D-33 cleanup
