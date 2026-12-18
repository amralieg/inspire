# qe2e01 result (REQ-E2E-01)
REQ-E2E-01 ALREADY-ON-DEV (origin/dev 92c9a45ed): code fixes 6d08c898f, 72c23f3ae and B05/B06 rows in mvp.mjs (dbbcb5246, bdf54958f) are on dev with fixture tests; no new code. Open item is the live chain proof (B05 Open MVP page data, B06 assets green) on an installed build.
INSTALL PASS: v1.6.2-rc.8 (dry-run release of origin/dev 92c9a45ed) installed through the workspace installer on my-aws, installer run 833898849875546 SUCCESS, scratch App inspire-c98-qe2e01 https://inspire-c98-qe2e01-7474654331476930.aws.databricksapps.com RUNNING (new App, no earlier job of its service principal).
Fixture (neutral): amr_ali_cat_02.c98_qe2e01_fx tables customers, orders, products; App SP and walk SP granted read.
Walk 1 (journey start, Discover launch, desktop) submitted on my-aws: run 511110411156797, results /Workspace/Users/amr.ali@databricks.com/c98-qe2e01-walks/qe2e01s_20261218T141827Z.
Created for D-33 cleanup after the walks: App inspire-c98-qe2e01, schema amr_ali_cat_02.c98_qe2e01_fx, install folders c98qe2e01, workspace folder c98-qe2e01-walks.
Not yet done: B01-B06 live rows on this build, value, docs, MVP build. Not worked on: other REQ rows.
WAITING 511110411156797 my-aws read results.json of the start walk for the session id, then submit journey review --session ID --wait, then mvp.mjs --session ID --vp desktop and --vp laptop (B04-B06), then D-33 cleanup
Start walk 511110411156797 (my-aws, desktop) results: session 1797603627105399635; J01_home, J02_getstarted, W01..W09, M01_monitor all PASS (0 console errors, no 4xx/5xx).
Review walk (journey --phase review --wait) submitted: run 47927107792341, results /Workspace/Users/amr.ali@databricks.com/c98-qe2e01-walks/qe2e01r1_20261218T142556Z
WAITING 47927107792341 my-aws read results.json of the review walk, then run mvp.mjs --session 1797603627105399635 --vp desktop and --vp laptop (B04-B06), then D-33 cleanup
qe2e01r1 (continues qe2e01 from origin/scratch/c98_qe2e01 49fb2af61; build = dry-run v1.6.2-rc.8 of origin/dev 92c9a45ed; App https://inspire-c98-qe2e01-7474654331476930.aws.databricksapps.com, my-aws)
R01_list PASS review use case list opens (desktop 1440x900, 0 console errors, no 4xx/5xx), review walk run 29631350363506, results qe2e01r2_20261218T171342Z/shots/R01_list_desktop_light.png
R02_detail PASS use case detail "Segment Customers by Tenure" opens (same run, shot R02_detail_desktop_light.png)
R03_value PASS Calculate value, accept and save: GET history 200, POST scope 200, POST preview 200, PUT answers 200 (same run, shot R03_value_desktop_light.png)
mvp run 940966969150140 (qe2e01r2) FAILED rc=1 in 22 s: --app was passed as the App name, not its URL (TypeError Invalid URL in walklib.openContext); walker input error, no product signal.
mvp desktop walk resubmitted with the App URL: run 112874538657458 (my-aws), results /Workspace/Users/amr.ali@databricks.com/c98-qe2e01-walks/qe2e01r1_20261218T172400Z. No job of the App's service principal was running at submit.
Created for D-33 cleanup: App inspire-c98-qe2e01, schema amr_ali_cat_02.c98_qe2e01_fx, install folders c98qe2e01, workspace folder c98-qe2e01-walks.
WAITING 112874538657458 my-aws read results.json of the mvp desktop walk (B04-B06 rows) in qe2e01r1_20261218T172400Z; then submit mvp.mjs --vp laptop (same session, same App URL); then D-33 cleanup
