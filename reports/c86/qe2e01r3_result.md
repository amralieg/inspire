# qe2e01r3 result (REQ-E2E-01)
REQ-E2E-01 ALREADY-ON-DEV (origin/dev 92c9a45ed): code fixes 6d08c898f, 72c23f3ae and B05/B06 rows in mvp.mjs (dbbcb5246, bdf54958f) are on dev with fixture tests; no new code. Open item is the live chain proof (B05 Open MVP page data, B06 assets green) on an installed build.
INSTALL PASS: v1.6.2-rc.8 (dry-run release of origin/dev 92c9a45ed) installed through the workspace installer on my-aws, installer run 833898849875546 SUCCESS, scratch App inspire-c98-qe2e01 https://inspire-c98-qe2e01-7474654331476930.aws.databricksapps.com RUNNING (new App, no earlier job of its service principal).
Fixture (neutral): amr_ali_cat_02.c98_qe2e01_fx tables customers, orders, products; App SP and walk SP granted read.
Walk 1 (journey start, Discover launch, desktop) submitted on my-aws: run 511110411156797, results /Workspace/Users/amr.ali@databricks.com/c98-qe2e01-walks/qe2e01s_20261218T141827Z.
Created for D-33 cleanup after the walks: App inspire-c98-qe2e01, schema amr_ali_cat_02.c98_qe2e01_fx, install folders c98qe2e01, workspace folder c98-qe2e01-walks.
Not yet done: B01-B06 live rows on this build, value, docs, MVP build. Not worked on: other REQ rows.
Start walk 511110411156797 (my-aws, desktop) results: session 1797603627105399635; J01_home, J02_getstarted, W01..W09, M01_monitor all PASS (0 console errors, no 4xx/5xx).
Review walk (journey --phase review --wait) submitted: run 47927107792341, results /Workspace/Users/amr.ali@databricks.com/c98-qe2e01-walks/qe2e01r1_20261218T142556Z
qe2e01r1 (continues qe2e01 from origin/scratch/c98_qe2e01 49fb2af61; build = dry-run v1.6.2-rc.8 of origin/dev 92c9a45ed; App https://inspire-c98-qe2e01-7474654331476930.aws.databricksapps.com, my-aws)
R01_list PASS review use case list opens (desktop 1440x900, 0 console errors, no 4xx/5xx), review walk run 29631350363506, results qe2e01r2_20261218T171342Z/shots/R01_list_desktop_light.png
R02_detail PASS use case detail "Segment Customers by Tenure" opens (same run, shot R02_detail_desktop_light.png)
R03_value PASS Calculate value, accept and save: GET history 200, POST scope 200, POST preview 200, PUT answers 200 (same run, shot R03_value_desktop_light.png)
mvp run 940966969150140 (qe2e01r2) FAILED rc=1 in 22 s: --app was passed as the App name, not its URL (TypeError Invalid URL in walklib.openContext); walker input error, no product signal.
mvp desktop walk resubmitted with the App URL: run 112874538657458 (my-aws), results /Workspace/Users/amr.ali@databricks.com/c98-qe2e01-walks/qe2e01r1_20261218T172400Z. No job of the App's service principal was running at submit.
Created for D-33 cleanup: App inspire-c98-qe2e01, schema amr_ali_cat_02.c98_qe2e01_fx, install folders c98qe2e01, workspace folder c98-qe2e01-walks.
qe2e01r2 (continues qe2e01r1 from 3d29df1a6; same build v1.6.2-rc.8 of origin/dev 92c9a45ed, same App)
B01_list_build_mvp PASS desktop 1440x900, run 112874538657458 (my-aws), Review list shows Build MVP, 0 console errors, no 4xx/5xx, shot shots/B01_list_build_mvp_desktop_light.png in qe2e01r1_20261218T172400Z
B02_wizard PASS desktop, same run, wizard opens and steps to step 4 of 4 (Segment Customers by Tenure), shot B02_wizard_desktop_light.png
B03_start PASS desktop, same run, Start Use Case MVP with Genie clicked, build job 432310320174823 started 17:25Z, shot B03_start_desktop_light.png
B04_open_mvp FAIL(not yet a verdict) desktop, same run: row read "Building…" for the whole 26 min walk window (17:26-17:51Z); MVP build job 432310320174823 (my-aws, task inspire_notebook) is still RUNNING at 17:53Z, so the walker timed out, not a product failure yet
B05_mvp_page_data FAIL(not yet a verdict) desktop, same run: "Open MVP did not reach a build page" because B04 never reached Open MVP; re-walk needed after the build ends
B06_mvp_assets_green FAIL(not yet a verdict) desktop, same cause as B05
Laptop 1280x800 walk not submitted: a second start would launch a second build of the same use case; run it with --no-start after job 432310320174823 ends.
Created for D-33 cleanup (not yet deleted, walks pending): App inspire-c98-qe2e01, schema amr_ali_cat_02.c98_qe2e01_fx, install folders c98qe2e01, workspace folder c98-qe2e01-walks.
qe2e01r3 (continues qe2e01r2 from 2491c552e; same build v1.6.2-rc.8 of origin/dev 92c9a45ed, same App)
MVP build job 432310320174823 (my-aws) TERMINATED:SUCCESS. Rows B04-B06 re-walked with --no-start:
mvp desktop 1440x900 walk submitted: run 655906080916896 (my-aws), results /Workspace/Users/amr.ali@databricks.com/c98-qe2e01-walks/qe2e01r3_20261218T200134Z
mvp laptop 1280x800 walk submitted: run 631908314845783 (my-aws), results /Workspace/Users/amr.ali@databricks.com/c98-qe2e01-walks/qe2e01r3l_20261218T200155Z
Created for D-33 cleanup (not yet deleted, walks pending): App inspire-c98-qe2e01, schema amr_ali_cat_02.c98_qe2e01_fx, install folders c98qe2e01, workspace folder c98-qe2e01-walks.
WAITING 655906080916896,631908314845783 my-aws read results.json of both mvp walks (B04-B06 rows, desktop then laptop), record PASS/FAIL per row, then D-33 cleanup (App, schema, install folders, walks folder) and report DONE
