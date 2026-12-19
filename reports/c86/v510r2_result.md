REQ-510 install in progress: scratch App inspire-c98-v510 on my-gcp from origin/dev 56d14ea0e (dry-run release v1.6.2-rc.9, installer job pending).
WAITING install my-gcp read the installer run, then submit walk510.mjs
WAITING 474670965507542 my-gcp installer run for scratch App inspire-c98-v510 (build 28f322079, dry-run v1.6.2-rc.9); when SUCCESS, confirm App inspire-c98-v510 is ACTIVE, then submit walk510.mjs at 1440x900 and 1280x800 via submit_walk.py (--base /Workspace/..., '--' before walk args), screenshots to reports/c86/shots/REQ-510_<viewport>.png; delete App/job at the end (D-33)
v510r2: installer run 474670965507542 SUCCESS on my-gcp; App inspire-c98-v510 ACTIVE/RUNNING (build 28f322079, dry-run v1.6.2-rc.9). No run of the App service principal was active at submit.
v510r2: fixture schema c98_wk8_data.v510fx (6 long-named tables, owned by the walk identity, App SP granted USE SCHEMA/SELECT/READ_METADATA) created for the revoke hook; drop at the end (D-33).
v510r2: walk510.mjs submitted at 1440x900 and 1280x800 (one job, both viewports), run 59005786926919 on my-gcp, results folder /Workspace/Users/amr.ali@databricks.com/c98v510r2/v510r2_20261219T150218Z.
D-33 cleanup still to do: App inspire-c98-v510, schema c98_wk8_data.v510fx, workspace folder c98v510r2 (installer folder c98v510 if present).
WAITING 59005786926919 my-gcp when the walk run is TERMINATED: export the results folder, copy shots to reports/c86/shots/REQ-510_<viewport>.png, write REQ-510 PASS|FAIL rows per viewport, then D-33 cleanup (App, schema v510fx, workspace folders) and DONE
