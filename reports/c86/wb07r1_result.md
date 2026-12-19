# wb07r1 result (continues wb07): live-walk proof for REQ-1147 REQ-1149 REQ-1156 REQ-1159 REQ-1168 REQ-1170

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

WAITING 813894339871150 my-aws read results.json in /Workspace/Users/amr.ali@databricks.com/walks/wb07r1_20261219T083918Z (journey start, REQ-1147 REQ-038), record rows, then submit the next walks (W03..W09, REQ-1156 rows, REQ-1159 R01-R04, REQ-1170 B01-B06) at both viewports
