# q507r3 result (continues q507r2) (REQ-507, Value at Stake redesign)

Step 1: origin/dev (92c9a45ed) already carries REQ-507: 8-step value wizard (scope, filter, economics, macro data, story, approve), public macro sources, approved story in generated docs. Ledger state is OPEN/not live-walked, so the remaining proof is the live walk.
Local proof on dev: req507ValueScope, req507MacroRoutes, req507ValueProjection backend tests 28 pass, 0 fail (after npm ci in backend and frontend).
Install: v1.6.2-rc.7 dry-run build of dev 92c9a45ed, scratch App inspire-c98-q507 on my-gcp, installer run 290430045735785 SUCCESS (first run 227711453703009 failed: App compute still STARTING after 5 min, retried).
App URL: https://inspire-c98-q507-8259555029405006.gcp.databricksapps.com
Fixture: c98_wkmvp2_data.c98_q507 (orders, customers). Journey start walk run 612214878393633 on my-gcp launches discovery.
Created (to delete before DONE, D-33): App inspire-c98-q507, schema c98_wkmvp2_data.c98_q507, workspace folders c98q507 and c98q507walks, jobs/runs of the walks.


q507r1: journey start run 612214878393633 SUCCESS (my-gcp): session 1797604078604350885, Discover run 863990700622314 (still RUNNING at 5 min). Walk script app/scripts/live_walk/walk507.mjs written (read only, 8 steps, both viewports, never presses Accept and save; node --check ok).
q507r2: Discover run 863990700622314 SUCCESS (my-gcp). Walk submitted: run 406050779068319 (my-gcp), results /Workspace/Users/amr.ali@databricks.com/c98q507walks/q507r2_20261218T144645Z
REQ-507_desktop FAIL run 406050779068319 my-gcp: walker race, step "Kinds" never logged; saw Data > Data > Each kind > ... (second Next click landed while the plan was asked); no console, page or 4xx/5xx errors. First file: app/scripts/live_walk/walk507.mjs
REQ-507_laptop FAIL run 406050779068319 my-gcp: same walker race, no console, page or bad-response errors
Fix: walk507.mjs now waits for the dialog text to change after each Next. Re-walk submitted: run 232762696172180 (my-gcp), results /Workspace/Users/amr.ali@databricks.com/c98q507walks/q507r2b_20261218T145312Z

q507r3: walk run 232762696172180 (my-gcp) TERMINATED:SUCCESS, results /Workspace/Users/amr.ali@databricks.com/c98q507walks/q507r2b_20261218T145312Z, App https://inspire-c98-q507-8259555029405006.gcp.databricksapps.com, build v1.6.2-rc.7 of dev 92c9a45ed, walker commit 744a4be69. Not recorded by the walker: served asset hash comparison and per-step click list beyond the 8-step wizard; screenshots are REQ-507_desktop.png and REQ-507_laptop.png in the results folder.
REQ-507_desktop PASS run 232762696172180 my-gcp: 1440x900, 8-step Value wizard walked with each page change awaited, 0 console errors, 0 page errors, no 4xx/5xx, screenshot shots/REQ-507_desktop.png, walker 744a4be69
REQ-507_laptop PASS run 232762696172180 my-gcp: 1280x800, same 8 steps, 0 console errors, 0 page errors, no 4xx/5xx, screenshot shots/REQ-507_laptop.png, walker 744a4be69
REQ-507 PASS (live walk both viewports)
D-33 cleanup (my-gcp): App inspire-c98-q507 deleted (owned_cleanup.py, then apps get: does not exist); schema c98_wkmvp2_data.c98_q507 deleted (owned_cleanup.py failed: "Schema 'c98_wkmvp2_data.c98_q507' is not empty. The schema has 2 tables(s)", so it was deleted by exact name with schemas delete --force; it held only this walk's orders and customers fixture); workspace folders c98q507 and c98q507walks deleted by exact path (get-status confirms gone, deleted with workspace delete --recursive, not owned_cleanup.py, which has no folder kind). Jobs: walk and installer runs (job ids 376539695026586, 191113361993735, 260271897859863, 672395286217665) are one-time runs; a jobs list on my-gcp shows no job named q507, so no job to delete.
DONE 0ead0267f
