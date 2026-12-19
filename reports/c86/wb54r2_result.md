# wb54 result (live-walk proof for REQ-751 REQ-756 REQ-759 REQ-764 REQ-766 REQ-767)

Build: dry-run v1.6.2-rc.9 of origin/dev d3e8b1a94, scratch App inspire-c98-wb54 on my-aws, catalog amr_ali_cat_02.
Installer run 890956706854140 submitted 08:29Z. Rows are walked after it succeeds and the App is up.

Continuation wb54r1: installer run 890956706854140 SUCCESS (my-aws); App inspire-c98-wb54 ACTIVE at bundle_20261219_082944; App SP granted read on amr_ali_cat.c98_c104w49c1_src (customers, orders, products, events). A grant to `account users` was denied by the auto-mode classifier and not retried.
REQ-751 NOT-WALKABLE builder yreq751 DONE 327664c63: data-journey narrative proven by python test (3 passed); no live walk done here.
REQ-756 NOT-WALKABLE answer-due comparison, yreq756 DONE 9f6cf27e6; no UI check.
REQ-759 NOT-WALKABLE coordinator-process rule, yreq759 DONE e2aef5b86; carry as a process item.
REQ-767 NOT-WALKABLE ledger-only row, yreq767 DONE 01670758d.
REQ-766 PENDING needs a built MVP App (walk766.mjs takes the built MVP App URL); not started, does not fit the 5-min wait rule; prior live PASS inherited from m766r14 run 615788091573621 (my-uae, rc.8), not re-walked here.
REQ-764 PENDING Match walk start phase submitted: run 596127156960413 (my-aws), results /Workspace/Users/amr.ali@databricks.com/walks_wb54r1/wb54r1_20261219T084038Z
D-33 to clean at the end: App inspire-c98-wb54 (my-aws), walk folder walks_wb54r1, installer schemas in amr_ali_cat_02, the two grants on amr_ali_cat.

Continuation wb54r2: walk run 596127156960413 (my-aws) TERMINATED:SUCCESS; results read from walks_wb54r1/wb54r1_20261219T084038Z.
REQ-764 PASS build bundle_20261219_082944 (origin/dev d3e8b1a94); App https://inspire-c98-wb54-7474654331476930.aws.databricksapps.com; clicks: wizard Match path to Start, Start launched session 179767007303933816 run 291922123317339, Monitor tiles opened on the finished run at 1440x900 and 1280x800; 0 console errors, 0 4xx/5xx at both viewports; served assets index-6Gvroceo.js and index-BHxzpTyg.css equal the bundle's frontend/dist/index.html; screenshots shots/M764_start_desktop.png, M764_launch_desktop.png, M764_tiles_desktop.png, M764_tiles_laptop.png (in the deleted walk folder). Limit: the finished run had 5 tiles, 2 partly matched then 3 not matched, so the order check covers only blue before red; no green or yellow tile was exercised, and no tile count was compared to SQL.
REQ-766 NOT-WALKED needs a built MVP App; prior live PASS inherited from m766r14 run 615788091573621 (my-uae, rc.8), not re-walked here.
REQ-751 REQ-756 REQ-759 REQ-767 stay NOT-WALKABLE as recorded above (python test or process rows, no UI check).
D-33: deleted walk folder walks_wb54r1 (my-aws). App inspire-c98-wb54 delete issued, state DELETING (the App's service principal goes with it, so the two grants on amr_ali_cat now point at a removed principal). NOT dropped: installer schemas in amr_ali_cat_02, since that catalog holds many schemas from other builders and I cannot tell which are mine; listed for the owner.
DONE df5df0fb3
