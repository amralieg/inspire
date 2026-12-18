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
Review walk 47927107792341 (r1): first attempt FAILED after 5802s (monitor loop job=? for ~90 min, M02_monitor_done FAIL, then Playwright TimeoutError 60s waiting for a Review row checkbox); retry CANCELED by a user after ~70 min, no logs. Treated as walker/infrastructure, not resubmitted as a 90-min wait. Not re-run: review walk (B01-B03 value rows).
qe2e01r2 submitted mvp.mjs desktop (B04-B06 chain) directly on session 1797603627105399635: run 940966969150140, results /Workspace/Users/amr.ali@databricks.com/c98-qe2e01-walks/qe2e01r2_20261218T171803Z. Note: a run by this App's SP (another builder's q578 fixture "Match walk") was active at submit time.
Created for D-33 cleanup: App inspire-c98-qe2e01, schema amr_ali_cat_02.c98_qe2e01_fx, folders c98qe2e01, c98-qe2e01-walks.
WAITING 940966969150140 my-aws read results.json of the mvp desktop walk (B01-B06 rows); if the Review list is empty, record FAIL with repro (first file: app/scripts/live_walk/journey.mjs review phase, discovery for session 1797603627105399635); then mvp.mjs --vp laptop, then D-33 cleanup
