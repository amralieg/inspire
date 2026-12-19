# wk17 result (REQ-374)
Build: dry-run v1.6.2-rc.9 of origin/dev f45dcc13f (>= 4ca26f988), target App inspire-c98-q329 (existing, updated in place) on my-aws.
Installer run 265291048564548 submitted 19:32Z (my-aws, existing App only, no App created).
REQ-374 NOT-YET-WALKED (waiting on install)
Install verified: installer run 265291048564548 SUCCESS; databricks apps get inspire-c98-q329 = RUNNING, deployment SUCCEEDED 2026-12-19T19:34:08Z, App https://inspire-c98-q329-7474654331476930.aws.databricksapps.com
Fixture (my-aws): amr_ali_cat_02.c98_wk17r1_fx.sales_orders, SQL: 3333 rows, 1 distinct unit_price (10.0), 9 distinct revenue; App SP and walk SP granted read. Cleanup D-33: drop schema c98_wk17r1_fx after walk (no App/job/alert/dashboard/Genie created by me).
Walk run 1012152949722757 (my-aws, journey.mjs --phase start, results /Workspace/Users/amr.ali@databricks.com/walks_wk17r1/wk17r1_20261219T193930Z); next: --phase review with the session id, then walk REQ-374 at 1440x900 and 1280x800, record served asset hash vs built index-Cvo2vtHT.js, compare numbers to the SQL above.
REQ-374 NOT-YET-WALKED (Discover run pending)
WAITING 1012152949722757 my-aws when TERMINATED: export results folder, read session id and Discover outcome (constant unit_price use case dropped, App names the data fact), run journey --phase review at both viewports, record hash
