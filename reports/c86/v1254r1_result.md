# v1254 result (REQ-1254)

Build: origin/dev 56d14ea0e, dry-run release v1.6.2-rc.9 (0 leak hits), built on a worker with the kit, installed to scratch App inspire-c98-v1254 on my-gcp (catalog c98_wk8_inst, workspace folder c98v1254).
Installer job submitted: run 230879632920394. The install driver (drive_install.py, state in ~/c98w/v1254/work/state.json) was left running; next session: confirm the run result, then walk the permission dialog (Copy clipboard text, scrollable statement box, PermissionRequired.jsx data-permission-box / data-permission-statements) at 1440x900 and 1280x800, screenshots to reports/c86/shots/REQ-1254_<viewport>.png.
Prior builders (g1254, h1254, xreq1254) recorded NOT-WALKABLE because the ledger row is an operator-script note; this brief names the dialog gap, so it is walked.
D-33 to clean up at the end: App inspire-c98-v1254, installer job runs, schema(s) created in c98_wk8_inst by the install.

WAITING 230879632920394 my-gcp read the installer run result, then walk the permission dialog at both viewports, write PASS/FAIL, delete App and schemas

## v1254r1 (continuation)
Run 230879632920394 (my-gcp) FAILED: root cause is infrastructure, "Workspace 8259555029405006 has reached the maximum limit of 100 apps" (step_create_app_and_find_sp). my-gcp and my-aws both list 100 apps; my-uae lists 97. Deleting apps this session does not own is destructive and was skipped.
Resubmitted once on my-uae (light, per the PROFILE note; catalog inspire_01, warehouse 0ece1cdc84e98661): same dry-run release v1.6.2-rc.9 built from 56d14ea0e (0 leak hits), installer run 142432019987546, scratch App inspire-c98-v1254, workspace folder c98v1254r1. Settings /home/amr.ali/rcset_v1254r1.json, release in ~/c98w/v1254r1/it/work/v1.6.2-rc.9/release, venv ~/c98w/v1254r1/it/venv (databricks-sdk).
D-33 to clean up at the end: App inspire-c98-v1254 (my-uae), installer job runs, schema(s) created in inspire_01 by the install, workspace folder /Users/amr.ali@databricks.com/c98v1254r1.
WAITING 142432019987546 my-uae read the installer run result (databricks jobs get-run-output on the task run), then walk the permission dialog (Copy clipboard text, scrollable statement box) at 1440x900 and 1280x800, shots to reports/c86/shots/REQ-1254_<viewport>.png, write PASS/FAIL, delete App, schemas and folder
