# walkmvp3 result (profile my-gcp)
BUILD origin/dev 216e52f09 (ancestor check ok). App inspire-c78-walk506b (reused, no job of its service principal running at submit), URL https://inspire-c78-walk506b-8259555029405006.gcp.databricksapps.com, serves index-CJWa6a3o.js / index-DW2VG1eW.css (served_assets.txt of the walk).
FIXTURE neutral synthetic tables c78_walkdev.c79_mvp3.customers and .orders (scratch catalog). Earlier run 402458472244239 failed at W03_data: the walk user (inspire_test_nonadmin) had no SELECT on the schema. I granted USE_SCHEMA, SELECT, READ_METADATA on the fixture schema to the walk user and SELECT, USE_SCHEMA to the App service principal (SHOW GRANTS confirms); no grant was refused.
STEP 1 Discover launch (journey.mjs --phase start, desktop): run 428795570048544 SUCCESS, rows J01..W09, M01 all PASS, no console errors, no 4xx/5xx. Session 1797298138018922157, Discover run 476478245686282. Results /Workspace/Users/amr.ali@databricks.com/walks/mvp3start_20261215T012708Z.
KNOWN RISK: walkwork1 found installed MVP Apps on my-gcp answering /api/app 500 (No module named 'requests'); a new MVP build on dev 216e52f09 may hit the same.
REQ-040 BLOCKED no built MVP yet (Discover run 476478245686282 still running; Build MVP, then walk, is next)
REQ-041 BLOCKED same
REQ-042 BLOCKED same
REQ-061 BLOCKED same
REQ-067 BLOCKED same
REQ-051 BLOCKED same
REQ-052 BLOCKED same
NOT WORKED ON: the MVP build and all 7 row walks at both viewports.
STEP 2 (walkmvp3b): Discover run 476478245686282 SUCCESS. Build MVP wizard (Recommended, App with Genie, Create a new App, Next, All Good Build it Now) via buildmvp_c80.mjs on installed v1.6.2-rc.9, walk run 101262689414409 SUCCESS, new App name inspire-live-walk-customer-3, MVP build job run 1118292456164191 (my-gcp, "Forecast Regional Signup Growth - v1") RUNNING. Earlier submits: probe 1078323003249154, build attempt 257221980797287 (wrong button name, nothing built).
NOT WORKED ON: all 7 row walks (REQ-040 REQ-041 REQ-042 REQ-051 REQ-052 REQ-061 REQ-067) wait for the MVP App.

# walkmvp3c (profile my-gcp, repo base origin/scratch/c80_walkmvp3b; merge of origin/dev not possible: GitHub clone/fetch rate limit)
MVP build job run 1118292456164191 SUCCESS. App inspire-live-walk-customer-3 RUNNING, URL https://inspire-live-walk-customer-3-8259555029405006.gcp.databricksapps.com, assets /assets/app.js and /assets/index.css (not a Vite hash build). Grant: USE_SCHEMA and SELECT on c78_walkdev.c79_mvp3 to the App service principal done, SHOW GRANTS confirms; nothing refused.
Probe walk (mvp_probe_c82.mjs, run 797013094577430 SUCCESS, results /Workspace/Users/amr.ali@databricks.com/walks/mvp3cprobe_20261215T113134Z, shots/probe_desktop.png and probe_laptop.png): at 1440x900 and 1280x800 GET /api/app returns 403 (not 500, so not C80-MVPAPP-500), page shows "This App could not start / This App does not list the tables it reads ...", console errors and 403 on /api/app.
ROOT CAUSE (product defect, not walk script): shell_core.py viewer_gate (SEC-02 F1) filters inspire_app.json "sources" through app_uses(); inspire_app.json lists sources [c78_walkdev.c79_mvp3.customers] but no page dataset sql or result_table of the built page names that table (or its scope view), so the list is empty and the App fails closed with 403. New issue: C82-MVPAPP-403 (High: every MVP App built on this build is unusable).
REQ-040 BLOCKED App never starts (403 C82-MVPAPP-403); desktop and laptop, probe_desktop.png, probe_laptop.png
REQ-041 BLOCKED same
REQ-042 BLOCKED same
REQ-051 BLOCKED same
REQ-052 BLOCKED same
REQ-061 BLOCKED same
REQ-067 BLOCKED same
CLEANUP D-33: deleted App inspire-live-walk-customer-3, MVP job 93320446262318, Genie space 01f1f877b2381039865983169a4dff6c; the build made no dashboard or alerts (alerts {}). Probe walk folder left in workspace (results only).
NOT WORKED ON: all 7 row walks (App cannot start), fixing C82-MVPAPP-403 (no product changes by brief).
BLOCKED MVP App returns 403 on /api/app at start (C82-MVPAPP-403), no row reachable
