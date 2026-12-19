# wkA1r8 (continues wkA1r7; REQ-179 REQ-197 REQ-210 REQ-214)
Walked dev sha: 357905845 (dry-run release v1.6.2-rc.9, profile my-uae, catalog vibe_airline_v509, App inspire-c98-wka1).
Earlier walks (c104w01r12sr10, my-gcp): REQ-179 FAIL (after as-is rebuild Build page reads "1 published, with a vibe ask not met" though no vibe given), REQ-197 PASS, REQ-210 FAIL (rebuild defaults to "Keep v1 live", implementWizard.js:557, publishes side App "-v2"), REQ-214 FAIL (scoreboard lists no asks while App serves the filter). Walks run before the build ended gave false FAILs.
Install: installer job run 329587200701630 on my-uae submitted 06:36Z; App URL https://inspire-c98-wka1-3642885996758754.14.azure.databricksapps.com (compute STARTING).
Created for D-33 cleanup: App inspire-c98-wka1, installer job, schema(s) in vibe_airline_v509, workspace folder /Users/amr.ali@databricks.com/c98wka1.
INSTALL PASS installer run 329587200701630 TERMINATED SUCCESS on my-uae; App inspire-c98-wka1 RUNNING (compute ACTIVE), deployment 01f1fb77 at 06:41Z
SETUP-SKIP PASS run 147370644455293 (my-uae), walkSetupSkipped.mjs: envSkipsSetupWizard true, no Setup Wizard text, desktop and laptop, 0 console errors, 0 4xx/5xx
FIXTURE wka1's schema vibe_airline_v509.wka1_fx no longer exists; created amrali_semunity.c98_wka1r1_fx (customers, franchises, transactions, suppliers copied from samples.bakehouse); granted the App SP and the walk identity read (D-33: drop the schema at the end)
WALK SUBMITTED journey.mjs --phase start on 4 fixture tables (amrali_semunity.c98_wka1r1_fx), run 944582978890637 on my-uae, results folder /Workspace/Users/amr.ali@databricks.com/c98wka1walks/wkA1r1j_20261219T065043Z (exact: wkA1r1j_20261219T065043Z)
START-WALK PASS run 944582978890637 (my-uae): J01, J02, W01-W09, M01 all PASS (desktop light, 0 console errors, 0 4xx/5xx); Discover launched, session 1797663219340542313, Discover run 983325780913225 (still RUNNING at 07:0xZ)
DISCOVER PASS run 983325780913225 (my-uae) TERMINATED SUCCESS; session 1797663219340542313
REVIEW WALK SUBMITTED journey.mjs --phase review --session 1797663219340542313 --wait, run 922245795656882 on my-uae, results folder /Workspace/Users/amr.ali@databricks.com/c98wka1walks/wkA1r3_20261219T070657Z
REVIEW WALK FAIL run 922245795656882 (my-uae), twice (attempts 149836351430501, 1009471487837224): journey.mjs --wait polled ~95 min, then row M02_monitor_done landed on the login.html OIDC redirect (blank page, 0 console errors) and journey.mjs:55 TimeoutError waiting for the review checkbox. Cause: walker session expired during the long --wait (Discover run 983325780913225 had already SUCCEEDED); not a product failure. No code change.
REVIEW WALK RESUBMITTED without --wait (REQ-1088) run 355824136095799 on my-uae, results folder /Workspace/Users/amr.ali@databricks.com/c98wka1walks/wkA1r4_20261219T102704Z
REVIEW WALK PASS run 355824136095799 (my-uae), folder wkA1r4_20261219T102704Z: R01_list, R02_detail, R03_value PASS (desktop light, 0 console errors, 0 4xx/5xx); use case "Choose Cities for New Franchises", session 1797663219340542313
BUILD MVP WALK SUBMITTED mvp.mjs run 614870781962188 on my-uae (--wait-min 4, desktop), results folder /Workspace/Users/amr.ali@databricks.com/c98wka1walks/wkA1r5_20261219T103350Z (App URL typed wrong once, first submit stopped before any run was created)
REQ-179 BLOCKED pending MVP build, then walkreq_mvp/rebuild/vibe at desktop and laptop
REQ-197 BLOCKED pending MVP build, then walkreq_mvp/rebuild/vibe at desktop and laptop
REQ-210 BLOCKED pending MVP build, then walkreq_mvp/rebuild/vibe at desktop and laptop
REQ-214 BLOCKED pending MVP build, then walkreq_mvp/rebuild/vibe at desktop and laptop
NOTE wkA1r5 MVP walk FAIL root cause: 403 on create-schema, test principal lacked CREATE SCHEMA on catalog vibe_airline_v509 (owned by Amr); granted CREATE_SCHEMA to it on my-uae, then resubmitted mvp.mjs
MVP WALK wkA1r6 run 177388612895848 (my-uae) TERMINATED SUCCESS, folder wkA1r6_20261219T104533Z: B01_list_build_mvp, B02_wizard, B03_start PASS (desktop light, 0 console errors, 0 4xx/5xx); B04_open_mvp, B05_mvp_page_data, B06_mvp_assets_green FAIL only because the walker's 25 min wait ended while the build was still running (cell "Building…"); not a product verdict yet.
MVP BUILD still running at 11:19Z: job 359958340906625 (go/inspire - MVP - AI001UC003 Choose Cities for New Franchises - v1), run 876931675441561 RUNNING since 10:48Z (task inspire_notebook), my-uae.
REQ-179 BLOCKED pending MVP build run 876931675441561, then walkreq_mvp/rebuild/vibe at desktop and laptop
REQ-197 BLOCKED pending MVP build run 876931675441561, then walkreq_mvp/rebuild/vibe at desktop and laptop
REQ-210 BLOCKED pending MVP build run 876931675441561, then walkreq_mvp/rebuild/vibe at desktop and laptop
REQ-214 BLOCKED pending MVP build run 876931675441561, then walkreq_mvp/rebuild/vibe at desktop and laptop
MVP BUILD run 876931675441561 (my-uae) TERMINATED SUCCESS (read by wkA1r8).
MVP READ WALK SUBMITTED mvp.mjs --no-start --vp desktop, run 1087445717950984 on my-uae, results folder /Workspace/Users/amr.ali@databricks.com/c98wka1walks/wkA1r8_20261219T120719Z (reads B04-B06)
WAITING 1087445717950984 my-uae read results.json in folder wkA1r8_20261219T120719Z (B04-B06); then mvp.mjs --vp laptop, then walkreq_mvp/walkreq_rebuild/walkreq_vibe at desktop and laptop via submit_walk.py (--app is the App URL, --base /Workspace/Users/amr.ali@databricks.com/c98wka1walks, '--' before walk args); D-33 cleanup of App inspire-c98-wka1, installer job, schemas amrali_semunity.c98_wka1r1_fx and vibe_airline_v509 install schemas (and the CREATE_SCHEMA grant), folder c98wka1
