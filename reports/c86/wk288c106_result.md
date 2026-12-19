# wk288c106r1 (REQ-288 live walk), dev f039e503e, profile my-gcp
Earlier walks: q288r1 found a fresh base install is NOT walkable for REQ-288 (row, drawer and batch Unmerge exist only in a built entity-matching MVP App); a walk needs discovery plus Build MVP, then mvpwalk288.mjs.
Build: dry-run release v1.6.2-rc.6 of dev f039e503e, settings ~/rcset_wk288c106r1.json (catalog c98_wk8_inst, App inspire-c98-wk288c106r1, workspace folder c98wk288c106r1).
Install attempt 1: run 753329934316379 INTERNAL_ERROR (App compute still STARTING after 5 min; compute ACTIVE afterwards). Resubmitted once on my-gcp: run 27127223954533.
Created for D-33 cleanup: App inspire-c98-wk288c106r1, schemas created by the installer in c98_wk8_inst, workspace folder /Users/<me>/c98wk288c106r1.
Install attempt 2: run 27127223954533 SUCCESS; databricks apps get inspire-c98-wk288c106r1 = RUNNING, URL https://inspire-c98-wk288c106r1-8259555029405006.gcp.databricksapps.com (wizard-skipped check owed, walk below).
REQ-288 WAITING no verdict: the MVP-only Unmerge UI needs discovery plus Build MVP, longer than this session budget.
Smoke walk (wizard-skip, console, 4xx/5xx, both viewports) submitted: run 556349592194323 on my-gcp, results folder /Workspace/Users/amr.ali@databricks.com/c98wk288c106r1/walks/wk288c106r1_20261219T060755Z (databricks workspace export-dir ... --profile my-gcp).
WAITING 556349592194323 my-gcp read results.json from the results folder (wizard skipped, no console errors or 4xx/5xx), record it, then discovery with fixture tables, Build MVP (mvp.mjs), mvpwalk288.mjs at 1440x900 and 1280x800 via submit_walk.py, then D-33 cleanup of App inspire-c98-wk288c106r1, installer schemas in c98_wk8_inst, folder c98wk288c106r1
