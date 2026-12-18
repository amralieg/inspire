# qe2e01 result (REQ-E2E-01)
REQ-E2E-01 ALREADY-ON-DEV (origin/dev 92c9a45ed): code fixes 6d08c898f, 72c23f3ae and B05/B06 rows in mvp.mjs (dbbcb5246, bdf54958f) are on dev with fixture tests; no new code. Open item is the live chain proof (B05 Open MVP page data, B06 assets green) on an installed build.
INSTALL PASS: v1.6.2-rc.8 (dry-run release of origin/dev 92c9a45ed) installed through the workspace installer on my-aws, installer run 833898849875546 SUCCESS, scratch App inspire-c98-qe2e01 https://inspire-c98-qe2e01-7474654331476930.aws.databricksapps.com RUNNING (new App, no earlier job of its service principal).
Fixture (neutral): amr_ali_cat_02.c98_qe2e01_fx tables customers, orders, products; App SP and walk SP granted read.
Walk 1 (journey start, Discover launch, desktop) submitted on my-aws: run 511110411156797, results /Workspace/Users/amr.ali@databricks.com/c98-qe2e01-walks/qe2e01s_20261218T141827Z.
Created for D-33 cleanup after the walks: App inspire-c98-qe2e01, schema amr_ali_cat_02.c98_qe2e01_fx, install folders c98qe2e01, workspace folder c98-qe2e01-walks.
Not yet done: B01-B06 live rows on this build, value, docs, MVP build. Not worked on: other REQ rows.
Start walk 511110411156797 (my-aws, desktop) results: session 1797603627105399635; J01_home, J02_getstarted, W01..W09, M01_monitor all PASS (0 console errors, no 4xx/5xx).
Review walk (journey --phase review --wait) submitted: run 47927107792341, results /Workspace/Users/amr.ali@databricks.com/c98-qe2e01-walks/qe2e01r1_20261218T142556Z
Review walk 47927107792341 failed: Discover job was still running when it started (wait for first checkbox timed out) and its auth bounced to login; run cancelled. Discover run 64904558948740 has since ended SUCCESS.
Review walk rerun (journey --phase review, session 1797603627105399635) submitted: run 29631350363506, results /Workspace/Users/amr.ali@databricks.com/c98-qe2e01-walks/qe2e01r2_20261218T171342Z
WAITING 29631350363506 my-aws read results.json of the review walk (expect all PASS), then run mvp.mjs --session 1797603627105399635 --vp desktop and --vp laptop via submit_walk.py (B04-B06), then D-33 cleanup (App inspire-c98-qe2e01, schema amr_ali_cat_02.c98_qe2e01_fx, install folders c98qe2e01, folder c98-qe2e01-walks)
