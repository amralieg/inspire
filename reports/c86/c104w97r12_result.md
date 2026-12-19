# c104w97 result (REQ-594c, REQ-594d, REQ-594e), continued by r12

Branch scratch/c98_c104w97 from origin/dev aa1381c5c. No source change: all three rows are already on origin/dev (code and tests); only the live walk is missing.

REQ-594c BLOCKED-UNTIL-WALK on dev: brand_perception and external_factor drivers with their own steps (f65250512, app/backend/lib/valueDrivers.json, app/backend/test/r594_valueKinds.test.js T-594-c-03/04). Live walk not yet done.
REQ-594d BLOCKED-UNTIL-WALK on dev: Marketplace listings, Request Access link, plain none line (f65250512, 64f0d362b, 260302405; app/frontend/src/components/value/StepMacro.jsx, app/backend/lib/marketplaceListings.js). Live walk not yet done.
REQ-594e BLOCKED-UNTIL-WALK on dev: Terms step has the accept tick below the text, which enables "Accept and save" (3c7953f02; app/frontend/src/components/valueWizard/StepSave.jsx). Live walk not yet done.

Lines added/removed: src 0/0, tests 0/0.

## State
- Release: dry-run v1.6.2-rc.7-dry built from aa1381c5c (leak scan 0 hits), uploaded to the my-gcp workspace.
- Installer run 724449672319754 on my-gcp for scratch App inspire-c98-c104w97, catalog amrali_wwi.
- Fixture schema amrali_wwi.c98_c104w97_src: customers, products, orders, events (created).
- D-33 to clean up at the end: App inspire-c98-c104w97, schema amrali_wwi.c98_c104w97_src, workspace folder c98c104w97, installer-created jobs.


## c104w97r1
Installer run 724449672319754 SUCCESS; App inspire-c98-c104w97 RUNNING (active deployment SUCCEEDED, traffic switched). Setup wizard skip: confirmed by the journey start walk below.
Walk run 128279274239572 (journey.mjs --phase start, 4 fixture tables) started the Discover run; results folder /Workspace/Users/amr.ali@databricks.com/walks/c104w97r1_20261219T013416Z (a first mis-ordered submit, run 979093852850907, was cancelled).


## c104w97r2
Walk run 128279274239572 failed at W03_data: the App service principal had only BROWSE, CREATE_SCHEMA and USE_CATALOG on amrali_wwi. The installer never grants read on the install catalog (decided: inspire_setup.py _read_catalogs, test_setup.py SAMECAT), and r1 installed with amrali_wwi as both install catalog and data catalog. Environment fault, not a product bug; no source change. Fix: reinstall with install catalog c98_inst1410g and amrali_wwi as data catalog (the installer then grants read on it).

## c104w97r3
r2 left no release (release dir empty, no run id). r3 rebuilt the dry-run release v1.6.2-rc.9 from the same code (no source change) and will reinstall with install catalog c98_inst1410g.

## c104w97r4
No source change. Reused the dry-run release v1.6.2-rc.7-dry (same code, aa1381c5c). Reinstall on my-gcp with install catalog c98_inst1410g and data catalog amrali_wwi: installer run 265399038591981 (scratch App inspire-c98-c104w97).
Next: when it ends SUCCESS, confirm the App grants read on amrali_wwi, rerun journey.mjs --phase start (submit_walk.py --base /Workspace/...), then walk REQ-594c/d/e at 1440x900 and 1280x800, then D-33 cleanup (App, schema amrali_wwi.c98_c104w97_src, folder c98c104w97, installer jobs).

## c104w97r5
Installer run 265399038591981 SUCCESS on my-gcp. App inspire-c98-c104w97 RUNNING (https://inspire-c98-c104w97-8259555029405006.gcp.databricksapps.com), active deployment SUCCEEDED. App service principal now has SELECT, USE_SCHEMA, READ_METADATA, READ_VOLUME on amrali_wwi (the earlier missing read is fixed). No job of the App service principal was running before the walk.
Start walk (journey.mjs --phase start, 4 fixture tables) submitted as run 437461226287335; results folder /Workspace/Users/amr.ali@databricks.com/walks/c104w97r5_20261219T030831Z.

## c104w97r6
Start walk 437461226287335 failed at W03_data (SystemExit: walk journey.mjs red rc=1; W04-W09 BLOCKED): "table not pickable: amrali_wwi.c98_c104w97_src.customers state=person: the walk identity cannot read it". Environment fault (the walk SP inspire_test_nonadmin had no read on the fixture schema), not a product bug; no source change, so no new test.
Fix: granted USE_SCHEMA and SELECT to the walk SP on schema amrali_wwi.c98_c104w97_src only (dropped with the schema in D-33 cleanup).
Start walk resubmitted as run 1084802026003661 on my-gcp (4 fixture tables); results folder /Workspace/Users/amr.ali@databricks.com/walks/c104w97r6_20261219T032447Z.

## c104w97r7
Start walk 1084802026003661 (r6) got past W03 (W01-W08 PASS, 0 console errors) and failed at W09_launch: POST /api/inspire/runplans/launch 500, "PERMISSION_DENIED: Principal 'app-56sdhv inspire-c98-c104w97' does not have CREATE TABLE on Schema 'c98_inst1410g._inspire'". Cause: the install catalog's _inspire schema already existed from other scratch installs, and this App service principal held no grant on it (the schema grant list had no row for it). First file to look at if it repeats on a fresh install: app/agent/release/rc_install.py (sp_inspire_schema_grants check) and the installer grant step for a pre-existing _inspire schema.
Fix (environment, scratch catalog only): granted the App service principal USE_SCHEMA, SELECT, MODIFY, CREATE_TABLE, CREATE_VOLUME, CREATE_MODEL, READ_VOLUME, WRITE_VOLUME on c98_inst1410g._inspire (same set the sibling scratch App holds). No source change, no new test.
REQ-1471 is on origin/dev (b27a6ed39), so my-gcp submits are allowed again.
Start walk resubmitted as run 624327197544097 on my-gcp; results folder /Workspace/Users/amr.ali@databricks.com/walks/c104w97r7_20261219T033950Z.

## c104w97r8
Start walk 624327197544097 (r7) failed at W03_data with "--tables needs at least 2 tables that are readable; got 0". Cause: the r7 resubmit passed no --tables argument (task parameters end at "--phase start"; journey.mjs requires --tables for the start phase). Walk-submit error, not a product or grant fault: the fixture schema still has 4 tables and the walk SP holds SELECT and USE_SCHEMA on it. No source change, no new test.
Start walk resubmitted as run 252767809784748 on my-gcp with --tables customers,orders,products,events of amrali_wwi.c98_c104w97_src; results folder /Workspace/Users/amr.ali@databricks.com/walks/c104w97r8_20261219T042449Z.
Lines added/removed: src 0/0, tests 0/0.

## c104w97r9
Start walk 252767809784748 (r8) SUCCESS on my-gcp: W01-W09 and M01 PASS, 0 console errors, 0 bad responses; W09 launched Discover session 1797654457676481545, run 936079591689432 (results folder /Workspace/Users/amr.ali@databricks.com/walks/c104w97r8_20261219T042449Z). That Discover run was still RUNNING at r9 start, so the REQ-594c/d/e walk waits on it.
Lines added/removed: src 0/0, tests 0/0.


## c104w97r10
Discover run 936079591689432 is TERMINATED:SUCCESS on my-gcp. No walk script existed for the three rows, so r10 added app/scripts/live_walk/walk594.mjs (read only: ticks Brand perception and External factor on Kinds, checks their own pages, opens the Marketplace source, checks the accept tick sits below the terms and enables "Accept and save"; never presses it). Source change: none. Tests: none added (walk script only).
Walk submitted as run 789684320763732 on my-gcp (session 1797654457676481545, App inspire-c98-c104w97); results folder /Workspace/Users/amr.ali@databricks.com/walks/c104w97r10_20261219T045230Z.
Lines added/removed: src 0/0, tests 0/0 (walk script 100/0).


## c104w97r11
Walk 789684320763732 (r10) ended red on my-gcp: REQ-594 FAIL at both viewports with "Kinds step has no Include Brand perception / External factor" and no own kind page. Root cause (walker, not product): StepKinds (app/frontend/src/components/valueWizard/Steps.jsx) names each Include box from plan.drivers[].label, and valueCasePlan.js sets that label to the model name for the use case when it gives one, so the fixed label match in app/scripts/live_walk/walk594.mjs missed it. Console 0, bad responses 0, no 4xx/5xx. Product code unchanged; no source change.
Fix: walk594.mjs now ticks every Include box on Kinds and takes Brand perception and External factor as the last two (valueDrivers.json order), requiring 7 kinds and an own kind page titled with each of those two labels. Commit b74438583. noCompanyNames test 11/11 pass, notebook cmp ok.
Walk resubmitted as run 500185725078210 on my-gcp (session 1797654457676481545, App inspire-c98-c104w97); results folder /Workspace/Users/amr.ali@databricks.com/walks/c104w97r11_20261219T052051Z.
Lines added/removed: src 0/0, tests 0/0 (walk script 11/8).

## c104w97r12
Walk run 500185725078210 TERMINATED:SUCCESS on my-gcp (walk594.mjs, App inspire-c98-c104w97 https://inspire-c98-c104w97-8259555029405006.gcp.databricksapps.com, installed build v1.6.2-rc.7-dry from aa1381c5c, session 1797654457676481545); results folder /Workspace/Users/amr.ali@databricks.com/walks/c104w97r11_20261219T052051Z. Walker rows REQ-594_desktop and REQ-594_laptop both PASS, console 0, page errors 0, bad responses 0, failed requests 0. Screenshots viewed: Kinds lists 7 kinds including Customer perception (brand) and External factors, each ticked with its own step; Terms step shows the accept tick below the terms text with "Accept and save" enabled (never pressed).
REQ-594c PASS 1440x900 shots/REQ-594c_kinds_1440.png and 1280x800 shots/REQ-594c_kinds_1280.png; ticked the two last Include boxes, own kind pages opened; run 500185725078210
REQ-594d PASS 1440x900 shots/REQ-594d_market_1440.png and 1280x800 shots/REQ-594d_market_1280.png; opened the Marketplace source, listings and Request Access shown; run 500185725078210
REQ-594e PASS 1440x900 shots/REQ-594e_terms_1440.png and 1280x800 shots/REQ-594e_terms_1280.png; terms tick below the text, enables Accept and save; run 500185725078210
Not recorded: served asset hash (the walker does not log it; the App banner shows v1.6.2-rc.7).
Lines added/removed: src 0/0, tests 0/0.
D-33 cleanup: App inspire-c98-c104w97 deleted (get returns does not exist); schema amrali_wwi.c98_c104w97_src dropped (get returns does not exist); workspace folder c98c104w97 absent; no installer or walk jobs remain in the job list (no jobs match). Install catalog c98_inst1410g was not created by this task (it held other scratch installs' _inspire schema), so it is left and not dropped. The walk results folder under /walks is kept as evidence.
DONE 4bc64e532
