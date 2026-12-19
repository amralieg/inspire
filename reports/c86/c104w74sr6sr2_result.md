# c104w74sr6sr2 (continues c104w74sr6sr1; REQ-076, REQ-079, REQ-091, REQ-092)

Code audit: all four rows have code and tests on origin/dev (REQ-076 ba5883d46; REQ-079 ddb1691bf; REQ-091 1a6a6e12f/46f1a5f72; REQ-092 ca7d8ccfd, 9e191b115). No source change needed so far: 0 lines added/removed (src, tests). Each row still needs its live walk.

Build: dry-run release v1.6.2-rc.7 of aa1381c5c (leak scan 0 hits). Install: run 440164910766943 on my-gcp, App inspire-c98-c104w74s, catalog amrali_wwi.
Install attempt 1 (run 440164910766943) FAILED: App compute still STARTING after 5 min (installer RuntimeError); compute is ACTIVE now. Attempt 2: run 43388823797327.
Fixture: schema amrali_wwi.c98_c104w74s_src with customers(100), orders(200), products(60), events(150), column comments.

REQ-076 BLOCKED not walked yet: needs a finished Discover run, then a document job (Excel)
REQ-079 BLOCKED not walked yet: needs an MVP build, then the tag query
REQ-091 BLOCKED not walked yet: needs a build with an App
REQ-092 BLOCKED not walked yet: needs a built MVP App

Created for D-33 cleanup: App inspire-c98-c104w74s, schema amrali_wwi.c98_c104w74s_src, workspace folder c98c104w74s, installer artifacts.


c104w74sr2: installer run 43388823797327 SUCCESS; App inspire-c98-c104w74s deployed (deployment SUCCEEDED, compute ACTIVE, URL https://inspire-c98-c104w74s-8259555029405006.gcp.databricksapps.com). Submitted the start walk (wizard to Discover launch) on schema amrali_wwi.c98_c104w74s_src: run 275667884472710, results folder /Workspace/Shared/inspire-ai/walks_c104w74sr1/c104w74sr1_20261219T011527Z. Source change: 0 lines added/removed (src, tests).

c104w74sr2: start walk run 275667884472710 FAILED at W03_data (J01, J02, W01, W02 PASS): the App service principal had only BROWSE, CREATE_SCHEMA, USE_CATALOG on amrali_wwi, because that catalog was also the install catalog and the installer grants read only on other catalogs. Product behaviour as documented (installer message), so the fix is configuration: rebuilt the dry-run release v1.6.2-rc.7 (leak scan 0 hits) and reinstalling on my-gcp with install catalog c98_wk8_inst (existing) and the default data catalogs, so the installer grants read on amrali_wwi. Installer run 624325746962661 (my-gcp), same App inspire-c98-c104w74s. Source change: 0 lines added/removed (src, tests).
Extra D-33 cleanup: install schema left in amrali_wwi by the first install, install schema in c98_wk8_inst (check names when cleaning).

c104w74sr3: installer run 624325746962661 TERMINATED:SUCCESS; App inspire-c98-c104w74s deployment SUCCEEDED (02:15Z), compute ACTIVE; its service principal (2b1d442c) now holds SELECT, READ_METADATA, USE_CATALOG, USE_SCHEMA on amrali_wwi (databricks grants get catalog). Resubmitted the start walk: run 315986920902146 on my-gcp, results folder /Workspace/Shared/inspire-ai/walks_c104w74sr2/c104w74sr2_20261219T024302Z. Source change: 0 lines added/removed (src, tests).

c104w74sr4: run 315986920902146 FAILED at W03_data (J01, J02, W01, W02 PASS): "table not pickable ... state=person: the walk identity cannot read it". Root cause: the walk service principal (the signed-in person in the Data grid) had no USE SCHEMA/SELECT on the fixture schema (the App SP was already fine). Not a product bug (walk README documents the grant). Fix: granted USE_SCHEMA and SELECT on amrali_wwi.c98_c104w74s_src and USE_CATALOG on amrali_wwi to the walk SP (databricks grants update, my-gcp). Resubmitted the start walk: run 382725411881945 on my-gcp, results folder /Workspace/Shared/inspire-ai/walks_c104w74sr4/c104w74sr4_20261219T030230Z. Source change: 0 lines added/removed (src, tests).
Extra D-33 cleanup: walks_c104w74sr4 folder; revoke nothing needed (grants vanish with the schema).

c104w74sr5: start walk run 382725411881945 TERMINATED:SUCCESS on my-gcp: J01, J02, W01-W09, M01 all PASS at desktop/light, 0 console errors, 0 bad responses; assets index-BWby2VSo.js, index-BHxzpTyg.css. Setup wizard skipped (Home and Start pages opened directly on the installed App https://inspire-c98-c104w74s-8259555029405006.gcp.databricksapps.com). Discover launched on schema c98_c104w74s_src: session 1797649501161975795, Discover run 966956786431867 (my-gcp). Source change: 0 lines added/removed (src, tests).
Extra D-33 cleanup: walks_c104w74sr5 folder if created; all walks folders walks_c104w74sr1..sr4.

c104w74sr6s: Discover on session 1797649501161975795 FINISHED (7 use cases); review walk (run 620256813731967, my-gcp) R01 list, R02 detail, R03 value PASS desktop/light, 0 console errors. Rule since 03:29Z: no new run on my-gcp, and the App is on my-gcp, so I rebuilt on my-aws: fixture schema amr_ali_cat_02.c98_c104w74s_src (customers 100, products 60, orders 200, events 150, column comments), install catalog amr_ali_cat, App inspire-c98-c104w74s6, dry-run v1.6.2-rc.9 build from this branch head. Source change: 0 lines added/removed (src, tests).
Extra D-33 cleanup: my-aws App inspire-c98-c104w74s6, schema amr_ali_cat_02.c98_c104w74s_src, install schema in amr_ali_cat, folder c98c104w74s6; the my-gcp items listed above remain to be cleaned.

c104w74sr6s: installer run 365652363365946 (my-aws) TERMINATED:SUCCESS; App https://inspire-c98-c104w74s6-7474654331476930.aws.databricksapps.com ACTIVE, App SP 435ad69e holds SELECT on catalog amr_ali_cat_02; granted USE_SCHEMA and SELECT on the fixture schema to account users (walk identity). Submitted the start walk: run 255964646511629 on my-aws, results folder /Workspace/Shared/inspire-ai/walks_c104w74sr6s/c104w74sr6s_20261219T034952Z. Build: dry-run v1.6.2-rc.9 of this branch head (leak scan dry-run). Source change: 0 lines added/removed (src, tests).
Extra D-33 cleanup: walks_c104w74sr6s folder on my-aws; Discover and MVP-build jobs created by the App.

c104w74sr6sr1: start walk 255964646511629 (my-aws) SUCCESS: wizard skipped, J01-W09, M01 PASS, 0 console errors, assets index-BWby2VSo.js / index-BHxzpTyg.css; Discover run 216749098466779 TERMINATED:SUCCESS on session 1797652341675881930 (App https://inspire-c98-c104w74s6-7474654331476930.aws.databricksapps.com). Source change: 0 lines added/removed (src, tests).
c104w74sr6sr1: submitted REQ-076 document walk (journey_docs.mjs) run 61145776601594 and MVP build (mvp.mjs, desktop) run 420738757741284 on my-aws, base /Workspace/Shared/inspire-ai/walks_c104w74sr6sr1. Extra D-33 cleanup: walks_c104w74sr6sr1 folder on my-aws, the MVP App and its jobs.

c104w74sr6sr2: REQ-076 PASS journey_docs walk run 61145776601594 (my-aws, App https://inspire-c98-c104w74s6-7474654331476930.aws.databricksapps.com, session 1797652341675881930, assets index-BWby2VSo.js): 42 rows PASS, 0 console errors, 0 bad responses; Generate made 3 overall files (Excel, PDF, PowerPoint) and 5 single-use-case files; both downloaded workbooks (Live_walk_use_cases.xlsx, Live_walk_use_cases_1_selected.xlsx, zip magic 504b0304) have sheet "Use cases" with the ticked columns followed by one column per strategy level: the fixture strategy is one level deep, so the header ends "Strategy level 1" (column count = deepest path, xlsxDoc.js:94,132; multi-level headers are covered by c24ExcelGroups.ui.test.mjs, not re-proven live here). Evidence: walks_c104w74sr6sr1/c104w74sr6sr1_20261219T042120Z.
c104w74sr6sr2: MVP walk run 420738757741284 (mvp.mjs, desktop): B01-B03 PASS, B04 Open MVP FAIL "MVP cell ended as Building..." after 1542 s; REQ-079, REQ-091, REQ-092 need the built MVP App, investigating the MVP build job failure.
