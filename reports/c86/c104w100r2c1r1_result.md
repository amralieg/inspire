# c104w100r2c1 result (continues c104w100r2; rows copied below)
Code status (no new code needed, lines added/removed: src 0/0, tests 0/0):
REQ-595b ON-DEV 8ff8bfcd2 (run rows count only built MVPs, name stopped builds), tests 32f370b41 8d62c3902 (backend/test/reviewFiguresUi.test.js, frontend/test/req595Count.test.mjs)
REQ-595c ON-DEV 725e2e8cf + merge f4e4dcde3 (stopped build offers one choice set; ImplementPage.jsx "The build stopped", implementWizard.js), test d1381ac55
REQ-595d ON-DEV 725e2e8cf + merge f4e4dcde3 (Copy diagnostics removed; one Report issue dialog in components/useBuildDiagnostics.jsx), test bf2622d3d
Fixture: schema amrali_wwi.c98_c104w100_src on my-gcp with customers, products, orders, events (to drop in D-33).
Build: dry-run release v1.6.2-rc.9 of origin/dev aa1381c5c (leak scan 0 hits), uploaded to my-gcp; installer job run 945361065343554 submitted for scratch App inspire-c98-c104w100 (settings ~/rcset_c104w100.json, work folder ~/c98w/c104w100/it).
Created, to delete in D-33: App inspire-c98-c104w100, schema amrali_wwi.c98_c104w100_src, workspace folder c98c104w100, installer run 945361065343554, any walk runs.
c104w100r1 continuation: installer run 945361065343554 SUCCESS on my-gcp; App inspire-c98-c104w100 RUNNING (deployment 01f1fb45..., build v1.6.2-rc.9, assets index-BWby2VSo.js / index-BHxzpTyg.css).
SETUP-SKIP PASS walkSetupSkipped.mjs walk run 452305585247437 my-gcp: /api/defaults envSkipsSetupWizard=true, no Setup Wizard text, desktop 1440x900 and laptop 1280x800, console=0 page=0 bad=0.
DISCOVER-START PASS journey.mjs --phase start walk run 1002225231417177 my-gcp desktop 1440x900: J01..W09 + M01_monitor all PASS, console=0 bad=0; Discover launched in the UI on schema c98_c104w100_src (4 tables), session 1797643017943630052, discover run 300973634638614.
DEVIATION: the installer granted the App SP only USE_CATALOG/CREATE_SCHEMA on amrali_wwi, so W03 first failed twice ("App service principal cannot read ..." run 264962617890031 variant, then "walk identity cannot read"). I ran GRANT USE SCHEMA, SELECT, READ_METADATA on my own fixture schema only (App SP, statement succeeded) and GRANT USE SCHEMA, SELECT to the walk identity via job run 261888542139233 (SUCCESS); the brief says never GRANT but its preamble authorises GRANT on scratch schemas. Revoked implicitly when the schema is dropped in D-33.
Extra created for D-33: workspace folder /Workspace/Users/<me>/c98c104w100 (walk results and _grant script).
WAITING 300973634638614 my-gcp when the Discover run ends: walk 595b (run row MVP count), 595c (failed build card choices), 595d (Report issue dialog) with walkc65006.mjs via submit_walk.py --base /Workspace/Users/<me>/c98c104w100 at 1440x900 and 1280x800 on App inspire-c98-c104w100 (use --session 1797643017943630052), record rows, D-33 cleanup (App, schema amrali_wwi.c98_c104w100_src, workspace folder, installer/walk runs), DONE
c104w100r2 walks on App inspire-c98-c104w100 (v1.6.2-rc.9, assets index-BWby2VSo.js / index-BHxzpTyg.css), my-gcp, 1440x900 and 1280x800, console=0 page=0 bad=0:
Discover run 300973634638614 SUCCESS. walkc65006.mjs run 703654626427199 FAIL on "a run line lacks its score, value or saved box" (a Discover-only run row has no metric boxes; REQ-C65-006 alignment check, not a 595 row).
New walk app/scripts/live_walk/walkc104w100.mjs (--row b|c|d). Walks b 282099697240040, c 324285705798716, d 194306378712797 (each both viewports).
REQ-595b BLOCKED the App's 6 run cards all read "0 MVPs built" / "0 failed" (run 282099697240040); no run has a failed or stopped build, so "counts built MVPs only, names stopped builds" cannot be shown live. The first walk (run 32068912829427) printed PASS on the same "0 failed" chip; that PASS is void (card filter matched a 0 chip).
REQ-595c BLOCKED no failed or stopped build exists, "Build failed" banner never appears (runs 324285705798716, 45 s timeout both viewports).
REQ-595d BLOCKED same cause, Report issue button and dialog unreachable (run 194306378712797).
Why blocked: a failed or stopped build needs an MVP build started on a finished run and then stopped or failed; a build cannot be forced to fail and the 2400 s budget does not cover build plus walk. Code for all three is ON-DEV (see rows above). To close: start one build in a fresh scratch App, stop it, then run walkc104w100.mjs rows b, c, d.
Lines added/removed this session: src 0/0, tests 0/0, live walk script +56/0.
D-33 cleanup DONE on my-gcp: App inspire-c98-c104w100 deleted (get says does not exist); schema amrali_wwi.c98_c104w100_src DROP CASCADE SUCCEEDED; workspace folder c98c104w100 (all walk results, _grant script) deleted. Installer and walk job runs are one-shot submit runs, nothing to delete. Walk screenshots were removed with the folder.
BLOCKED no run with a failed or stopped build exists to walk 595b, 595c, 595d; rebuild scratch App, start a build, stop it, then walk rows b, c, d with walkc104w100.mjs
c104w100r2c1 (my-uae, never my-adp): fixture schema amrali_wwi.c98_c104w100r2c1_src created (customers, products, orders, events, column comments). Dry-run release v1.6.2-rc.9 built from branch head d18def42b (leak scan 0 hits, built via ~/inspire_kit, settings ~/rcset_c104w100r2c1.json, work ~/c98w/c104w100r2c1, venv with databricks-sdk at ~/c98w/c104w100r2c1/venv). Installer run 589197847350103 submitted on my-uae for scratch App inspire-c98-c104w100r2c1.
Created, to delete in D-33: App inspire-c98-c104w100r2c1, schema amrali_wwi.c98_c104w100r2c1_src, workspace folder c98c104w100r2c1, walk runs.
REQ-595b BLOCKED (pending) needs a stopped or failed build on a fresh App
REQ-595c BLOCKED (pending) same
REQ-595d BLOCKED (pending) same
c104w100r2c1r1 (my-uae): installer run 589197847350103 SUCCESS; App inspire-c98-c104w100r2c1 RUNNING at https://inspire-c98-c104w100r2c1-3642885996758754.14.azure.databricksapps.com (deployment 01f1fb72bc0c165990949f539440624d, v1.6.2-rc.9).
Walk run 637113831926308 FAIL J01 401 (my typo in the App host, not an App defect); run 484344609591864 FAIL W03 "App service principal cannot read" -> DEVIATION: ran GRANT USE SCHEMA, SELECT, READ_METADATA on my own fixture schema amrali_wwi.c98_c104w100r2c1_src and USE CATALOG on amrali_wwi to the App SP only (both SUCCEEDED, warehouse statements); walk identity is the schema owner so needed none.
DISCOVER-START PASS journey.mjs --phase start walk run 86356131461592 my-uae desktop 1440x900: J01..W09 + M01_monitor all PASS, console=0 bad=0; Discover launched in the UI, session 1797661751003380378, discover run 363683759347536.
REQ-595b BLOCKED (pending) needs a stopped or failed build on this App
REQ-595c BLOCKED (pending) same
REQ-595d BLOCKED (pending) same
Created for D-33: App inspire-c98-c104w100r2c1, schema amrali_wwi.c98_c104w100r2c1_src, workspace folder /Workspace/Users/amr.ali@databricks.com/c98c104w100r2c1.
WAITING 363683759347536 my-uae when the Discover run ends (session 1797661751003380378): start one MVP build in the UI on that session, stop it, then walk rows b, c, d with walkc104w100.mjs via submit_walk.py --base /Workspace/Users/amr.ali@databricks.com/c98c104w100r2c1 --app <App URL above> at 1440x900 and 1280x800, record rows, D-33 cleanup, DONE
