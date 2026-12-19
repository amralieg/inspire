# wb56 result (walk proof for REQ-775..780), base origin/dev d3e8b1a94
Build: dry-run release v1.6.2-rc.7 of origin/dev d3e8b1a94 (leak scan 0 hits). Install on my-gcp failed at App creation: "Workspace has reached the maximum limit of 100 apps" (installer run 147823469877139). Per Governor 18 profile rule, reinstalled on my-aws: installer run 511986548087088 TERMINATED SUCCESS, App inspire-c98-wb56 RUNNING (https://inspire-c98-wb56-7474654331476930.aws.databricksapps.com).
Fixture: amr_ali_cat.c98_wb56_src (customers, products, orders, events), App service principal granted read on amr_ali_cat.
Walk 1 (journey.mjs --phase start, discovery launch): run 956603322999437 on my-aws, results /Workspace/Users/amr.ali@databricks.com/walks_wb56/wb56_20261219T084617Z. Next: read results.json for the session id; then run walkreq776.mjs (from origin/scratch/c98_q776r3) and walkc104w65.mjs (REQ-771/777 Edit panel) with --session <id>, a ROI-absence walk for REQ-780 and a SQL-vs-page size check for REQ-779, at 1440x900 and 1280x800.
REQ-775 BLOCKED no App surface: process ask superseded by REQ-778 (builder yreq775 result e7253986c); nothing to walk.
REQ-776 PENDING needs the discovered session from walk 1
REQ-777 PENDING needs the discovered session from walk 1
REQ-778 BLOCKED no App surface: a skill text change in the claude repo (builder yreq778 9f54d105b); nothing to walk.
REQ-779 PENDING needs the discovered session from walk 1
REQ-780 PENDING needs the discovered session from walk 1
To delete before DONE (D-33): my-aws App inspire-c98-wb56, workspace folders c98wb56 and walks_wb56, schema amr_ali_cat.c98_wb56_src and the install schema in amr_ali_cat_02; my-gcp workspace folder c98wb56 and the schema the failed install made in c98_wk8_inst.
Run 956603322999437 root cause: walk script input error (journey.mjs --tables got short names orders, products, events; W03_data FAILED, W04-W09 BLOCKED), not infrastructure. Resubmitted with full catalog.schema.table names on my-aws: run 105609260735615, results /Workspace/Users/amr.ali@databricks.com/walks_wb56/wb56r1_20261219T085608Z.
wb56r2: walk run 105609260735615 SUCCESS (12 of 12 journey rows PASS, 0 console errors). Session id 1797670929542206763, assets index-6Gvroceo.js, index-BHxzpTyg.css. It launched discovery run 1030560520381409 on my-aws (RUNNING at 09:06Z); REQ-776/777/779/780 need its use cases (and a value for REQ-777 Edit panel), so the row walks cannot start yet.
WAITING 1030560520381409 my-aws when TERMINATED:SUCCESS, submit walkreq776.mjs (from origin/scratch/c98_q776r3, copied here), walkc104w65.mjs, REQ-780 ROI-absence and REQ-779 SQL-vs-page with --session 1797670929542206763 at 1440x900 and 1280x800 via submit_walk.py --base /Workspace/... wb56r2 -- --session ...
