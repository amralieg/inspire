# wb07r2 result (continues wb07r1): live-walk proof for REQ-1147 REQ-1149 REQ-1156 REQ-1159 REQ-1168 REQ-1170

Build: dry-run release v1.6.2-rc.9 of origin/dev d3e8b1a94, scratch App inspire-c98-wb07 on my-aws, workspace folder /Users/<me>/c98wb07/v1.6.2-rc.9, catalog amr_ali_cat.
Settings file ~/rcset_wb07.json; work folder ~/c98w/wb07 (it/ holds build, release and install logs).

Row reading (ledger text of origin/dev, builder results read):
- REQ-1147 relay of walkwiz4 (REQ-038 PASS, six other wizard rows blocked on one Discover run). Walk: journey start, REQ-038 pick-time copy sentence.
- REQ-1149 relay of fixttfucw03 (grant gap); re-run was REQ-1158 W03..W09, desktop only, laptop 1280x800 still owed. Walk: W03..W09 at both viewports.
- REQ-1156 walk list REQ-040/041/042/051/052/061/067 at both viewports.
- REQ-1159 walk445j: R01-R04 (R03 MVP App 500, R04 needs a value-vs-SQL compare).
- REQ-1168 test-only fix (hostedRun, req593a, c32Stab2), no screen; node suites cannot run serverless (CI hold), proof is GitHub CI on a pushed branch.
- REQ-1170 layout walks B01-B06 on both viewports.

Install: installer run 664957743507287 on my-aws (about 6 min).


wb07r1 notes:
- Fixture schema amr_ali_cat_02.c98_wb07_fx (customers, orders); App SP granted USE CATALOG/USE SCHEMA/SELECT/READ METADATA; App SP CAN_MANAGE on /Workspace/Users/<me>/walks.
- A grant to `account users` was denied by the permission classifier and not retried. A mistaken USE CATALOG on amr_ali_cat_02 to another builder's App SP (3042e650...) remains (its schema grant was revoked); not touched further.
- Walk SP on my-aws not yet identified (7332c15d... does not exist there); if W03 reports "table not pickable state=person", grant that identity on the fixture schema.
- Cleanup owed (D-33): App inspire-c98-wb07, schema amr_ali_cat_02.c98_wb07_fx, folder walks/wb07r1_*.
- Rows REQ-1147/1149/1156/1159/1170 still need walks; REQ-1168 needs GitHub CI on a pushed branch. No row proven yet.

wb07r2 rows (journey start walk run 813894339871150 on my-aws, desktop 1440x900 light, App https://inspire-c98-wb07-7474654331476930.aws.databricksapps.com, build v1.6.2-rc.9 of d3e8b1a94, served assets index-6Gvroceo.js index-BHxzpTyg.css ImplementWizard-DhFHSPka.css, results in /Workspace/Users/amr.ali@databricks.com/walks/wb07r1_20261219T083918Z, screenshots shots/<id>_desktop_light.png):
J01_home PASS desktop, 0 console errors, no 4xx/5xx
J02_getstarted PASS desktop, Get Started opened /#/start
W01_start PASS desktop
W02_path PASS desktop, GET /api/inspire/value/totals 200
W03_data PASS desktop, Let me choose, fixture tables ticked (REQ-1149 grant gap cleared on desktop)
W04_classify PASS desktop (POST /api/run/check net::ERR_ABORTED on navigation, row PASS per walk rules)
W05_links PASS desktop
W06_filters PASS desktop
W07_domains PASS desktop
W08_review PASS desktop, 1 run in plan
W09_launch PASS desktop, Discover run 1079755587828436 launched from session 1797669937904502355
M01_monitor PASS desktop
Scout reading of builder results: xreq1147 duplicate of REQ-1153 (no separate code), xreq1149 duplicate of REQ-1158 (1280x800 owed), xreq1156 scheduling note only, q1159 needs a built MVP App (R03 was C80-MVPAPP-500, R04 needed a value-vs-SQL compare; walk445j is not in the repo), xreq1170 fixed on scratch, needs live session with built MVPs.
Owed: REQ-1149 laptop 1280x800 (run 932369876141256 submitted, journey --phase start --vp laptop, results /Workspace/Users/amr.ali@databricks.com/walks/wb07r2_20261219T085101Z); REQ-1147 REQ-038 pick-time copy sentence has no row id in journey results, check W03 text; REQ-1156 REQ-040/041/042/051/052/061/067, REQ-1159 R01-R04, REQ-1170 B01-B06 need Discover run 1079755587828436 finished and an MVP App built (not started); REQ-1168 needs GitHub CI on a pushed branch.
Cleanup owed (D-33): App inspire-c98-wb07, schema amr_ali_cat_02.c98_wb07_fx, folders walks/wb07r1_*, walks/wb07r2_*.

WAITING 932369876141256 my-aws read results.json in /Workspace/Users/amr.ali@databricks.com/walks/wb07r2_20261219T085101Z, record laptop rows, then check Discover run 1079755587828436 and build an MVP App for the REQ-1156/1159/1170 walks
