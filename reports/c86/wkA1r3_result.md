# wkA1r2 result (continues wkA1r1; REQ-179 REQ-197 REQ-210 REQ-214)
Walked dev sha: 357905845 (dry-run release v1.6.2-rc.9, profile my-uae, catalog vibe_airline_v509, App inspire-c98-wka1).
Earlier walks (c104w01r12sr10, my-gcp): REQ-179 FAIL (after as-is rebuild Build page reads "1 published, with a vibe ask not met" though no vibe given), REQ-197 PASS, REQ-210 FAIL (rebuild defaults to "Keep v1 live", implementWizard.js:557, publishes side App "-v2"), REQ-214 FAIL (scoreboard lists no asks while App serves the filter). Walks run before the build ended gave false FAILs.
Install: installer job run 329587200701630 on my-uae submitted 06:36Z; App URL https://inspire-c98-wka1-3642885996758754.14.azure.databricksapps.com (compute STARTING).
Created for D-33 cleanup: App inspire-c98-wka1, installer job, schema(s) in vibe_airline_v509, workspace folder /Users/amr.ali@databricks.com/c98wka1.
REQ-179 BLOCKED pending install
REQ-197 BLOCKED pending install
REQ-210 BLOCKED pending install
REQ-214 BLOCKED pending install
INSTALL PASS installer run 329587200701630 TERMINATED SUCCESS on my-uae; App inspire-c98-wka1 RUNNING (compute ACTIVE), deployment 01f1fb77 at 06:41Z
SETUP-SKIP PASS run 147370644455293 (my-uae), walkSetupSkipped.mjs: envSkipsSetupWizard true, no Setup Wizard text, desktop and laptop, 0 console errors, 0 4xx/5xx
FIXTURE wka1's schema vibe_airline_v509.wka1_fx no longer exists; created amrali_semunity.c98_wka1r1_fx (customers, franchises, transactions, suppliers copied from samples.bakehouse); granted the App SP and the walk identity read (D-33: drop the schema at the end)
WALK SUBMITTED journey.mjs --phase start on 4 fixture tables (amrali_semunity.c98_wka1r1_fx), run 944582978890637 on my-uae, results folder /Workspace/Users/amr.ali@databricks.com/c98wka1walks/wkA1r1j_20261219T065043Z (exact: wkA1r1j_20261219T065043Z)
REQ-179 BLOCKED pending Discover and MVP build
REQ-197 BLOCKED pending Discover and MVP build
REQ-210 BLOCKED pending Discover and MVP build
REQ-214 BLOCKED pending Discover and MVP build
WAITING 944582978890637 my-uae when TERMINATED: read results.json in folder wkA1r1j_20261219T065043Z (session id, W/M rows); then journey.mjs --phase review --session ID --wait once Discover ends, build MVP, then walkreq_mvp/walkreq_rebuild/walkreq_vibe at desktop and laptop; D-33 cleanup of App inspire-c98-wka1, installer job, schemas amrali_semunity.c98_wka1r1_fx and vibe_airline_v509 install schemas, folder c98wka1
START-WALK PASS run 944582978890637 (my-uae): J01, J02, W01-W09, M01 all PASS (desktop light, 0 console errors, 0 4xx/5xx); Discover launched, session 1797663219340542313, Discover run 983325780913225 (still RUNNING at 07:0xZ)
REQ-179 BLOCKED pending Discover and MVP build
REQ-197 BLOCKED pending Discover and MVP build
REQ-210 BLOCKED pending Discover and MVP build
REQ-214 BLOCKED pending Discover and MVP build
DISCOVER PASS run 983325780913225 (my-uae) TERMINATED SUCCESS; session 1797663219340542313
REVIEW WALK SUBMITTED journey.mjs --phase review --session 1797663219340542313 --wait, run 922245795656882 on my-uae, results folder /Workspace/Users/amr.ali@databricks.com/c98wka1walks/wkA1r3_20261219T070657Z
REQ-179 BLOCKED pending review walk, MVP build and walkreq runs
REQ-197 BLOCKED pending review walk, MVP build and walkreq runs
REQ-210 BLOCKED pending review walk, MVP build and walkreq runs
REQ-214 BLOCKED pending review walk, MVP build and walkreq runs
WAITING 922245795656882 my-uae when TERMINATED: read results.json in folder wkA1r3_20261219T070657Z (review rows); build MVP; then submit_walk.py (--base /Workspace/Users/amr.ali@databricks.com/c98wka1walks, '--' before walk args) walkreq_mvp/walkreq_rebuild/walkreq_vibe at desktop and laptop; D-33 cleanup of App inspire-c98-wka1, installer job, schemas amrali_semunity.c98_wka1r1_fx and vibe_airline_v509 install schemas, folder c98wka1
