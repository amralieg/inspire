# c104w57r6 (continues r5) (REQ-1170, REQ-1177, REQ-1197)
Source change: none. Lines added/removed: src 0/0, tests 0/0.
Evidence on origin/dev (01c6a9641): REQ-1170 row-filter listing fix (REQ-803) is on dev as 17301a1fa; REQ-1177 and REQ-138 value-totals UNRESOLVED_COLUMN handling is on dev (baselinesOf in app/backend/server.js, test valueTotalsMeasured.test.js); REQ-1197 walk scripts on dev (q1197r7 merge b2fd28e62). Earlier branch commits for the same fixes were skipped as duplicates.
Build: dry-run v1.6.2-rc.9 of dev 01c6a9641, installing on scratch App inspire-c98-c104w57 (my-gcp, install catalog c98_wk8_inst), installer run 554936613917864.
REQ-1170 WAITING not walked yet (first install failed on infra, retry running)
REQ-1177 WAITING not walked yet (first install failed on infra, retry running)
REQ-1197 WAITING not walked yet (first install failed on infra, retry running)
Run 554936613917864 (my-gcp) failed on infrastructure: App compute stayed STARTING for 5 min (installer step_create_app_and_find_sp). Resubmitted once on my-uae, install catalog amrali_wwi (own schema only), scratch App inspire-c98-c104w57r1, run 782747880378908. The failed my-gcp App inspire-c98-c104w57 and its installer jobs still need D-33 cleanup.
c104w57r2: installer run 782747880378908 TERMINATED:SUCCESS on my-uae; App inspire-c98-c104w57r1 (https://inspire-c98-c104w57r1-3642885996758754.14.azure.databricksapps.com) RUNNING/ACTIVE, build v1.6.2-rc.9 of dev 01c6a9641.
Setup wizard skipped PASS: smoke walk run 764858571861961 (walks/c104w57r2smoke_20261218T221245Z), home page loads directly at 1440x900 and 1280x800 (light, dark), 8 cells PASS, 0 console errors, 0 4xx/5xx. Served asset index-BWby2VSo.js equals the built dist asset of the release.
Grants on amrali_wwi (scratch catalog): App SP USE CATALOG, USE SCHEMA, SELECT, READ METADATA; walk identity USE CATALOG, BROWSE, USE SCHEMA, SELECT, READ VOLUME.
Journey start walk (4 tables of amrali_wwi.sales, launches Discover) submitted: run 952394185437915 (walks/c104w57r2j_20261218T221427Z).
Journey start walk run 952394185437915 TERMINATED:SUCCESS: J01, J02, W01-W09, M01 PASS at 1440x900, 0 console errors, 0 4xx/5xx; served asset index-BWby2VSo.js; value/totals and value/answers 200. Discover launched: session 1797632216208220473, run 196586617881225 (my-uae, 22:17Z).
REQ-1170 WAITING needs finished Discover run 196586617881225 before mvp.mjs B01-B06
REQ-1177 WAITING needs finished Discover run 196586617881225 before walk_o.mjs R515_value_totals
REQ-1197 WAITING needs finished Discover run 196586617881225 before the Build MVP walk for REQ-004 and REQ-022
D-33 pending: delete App inspire-c98-c104w57r1 (my-uae), App inspire-c98-c104w57 (my-gcp), installer jobs and MVP build jobs after the walks.
c104w57r3: Discover run 196586617881225 TERMINATED:SUCCESS (my-uae). Submitted on App inspire-c98-c104w57r1, session 1797632216208220473: walk_o.mjs R515_value_totals desktop+laptop run 178985965456868 (walks/c104w57r3o_20261218T224704Z); mvp.mjs B01-B06 desktop run 972605909764368 (walks/c104w57r3m_20261218T224736Z).
REQ-1170 WAITING mvp.mjs B01-B06 run 972605909764368 (desktop; laptop after the build via --no-start)
REQ-1177 WAITING walk_o.mjs run 178985965456868
REQ-1197 FAIL-walker REQ-004/REQ-022 need a Measure editor and MVP scope row after B05; mvp.mjs has none. First file: app/scripts/live_walk/mvp.mjs (add a row after B05_mvp_page_data); only B01-B06 evidence recorded for this row until added.
c104w57r4: run 178985965456868 (walk_o, my-uae) INTERNAL_ERROR only because other R515 rows were red; REQ-1177 row R515_value_totals_desktop PASS and R515_value_totals_laptop PASS (0 console errors, walks/c104w57r3o_20261218T224704Z, App inspire-c98-c104w57r1, session 1797632216208220473). Not my rows, recorded: R515_uc_filter_chips (selectOption options[0] undefined) and R515_docs_list (no document listed) FAIL at both viewports.
REQ-1177 PASS R515_value_totals desktop and laptop, run 178985965456868, build v1.6.2-rc.9 of dev 01c6a9641
REQ-1170 B01_list_build_mvp PASS desktop (run 972605909764368, walks/c104w57r3m_20261218T224736Z)
REQ-1170 B02_wizard FAIL desktop: 403 POST /api/inspire/implement/create-schema, root cause App service principal lacked CREATE SCHEMA on scratch catalog amrali_wwi; B03-B06 FAIL as a consequence (build never started)
Fix: granted CREATE SCHEMA, USE SCHEMA, SELECT on amrali_wwi to the App service principal (scratch catalog, no code change). Rerun mvp.mjs desktop once: run 601513374191743 (walks/c104w57r4m_20261219T000754Z).
REQ-1197 FAIL-walker REQ-004/REQ-022 need a Measure editor and MVP scope row after B05; first file: app/scripts/live_walk/mvp.mjs
D-33 pending: App inspire-c98-c104w57r1 (my-uae), App inspire-c98-c104w57 (my-gcp), installer and MVP build jobs, MVP assets
c104w57r5: run 601513374191743 (mvp.mjs desktop, my-uae, walks/c104w57r4m_20261219T000754Z) TERMINATED:SUCCESS but rows red: B01 PASS; B02_wizard FAIL (403 POST /api/inspire/implement/create-schema, then strict-mode violation: [role=dialog] resolved to 2 elements); B03 FAIL (click timeout, wizard never reached Start); B04 FAIL (MVP cell "?" for 25 min); B05, B06 FAIL (no build page).
Root cause of the 403: create-schema runs with the signed-in person's token (app/backend/implementRoutes.js:1630, "the person's own sign-in creates the schema"), which in a walk is the walk SP (secret scope client id 7332c15d-aa7c-4a22-b18f-86b3d7e1f16f), not the App SP that r4 granted. Fix (scratch catalog grant, no code change): GRANT CREATE SCHEMA on amrali_wwi to the walk SP; verified with grants get.
Resubmitted once: mvp.mjs desktop run 507083302097370 (my-uae, walks/c104w57r5m_20261219T010556Z), session 1797632216208220473. Laptop B04-B06 (--no-start --vp laptop) and D-33 cleanup follow when it ends.
If B02 still shows "strict mode violation: [role=dialog] resolved to 2 elements" with no 403, record FAIL-walker: first file app/scripts/live_walk/mvp.mjs (const dlg = page.locator('[role=dialog]'), use .last()).
REQ-1170 B01 PASS desktop; B02-B06 WAITING 507083302097370
REQ-1177 PASS R515_value_totals desktop and laptop (run 178985965456868)
REQ-1197 FAIL-walker REQ-004/REQ-022 need a Measure editor and MVP scope row after B05; first file app/scripts/live_walk/mvp.mjs
D-33 pending: App inspire-c98-c104w57r1 (my-uae), App inspire-c98-c104w57 (my-gcp), installer and MVP build jobs, MVP assets
c104w57r6: run 507083302097370 (mvp.mjs desktop, my-uae, walks/c104w57r5m_20261219T010556Z, App inspire-c98-c104w57r1, session 1797632216208220473, build v1.6.2-rc.9 of dev 01c6a9641) TERMINATED:SUCCESS. The walk-SP CREATE SCHEMA grant cleared the earlier 403.
REQ-1170 B01_list_build_mvp PASS desktop (0 console errors, 0 4xx/5xx)
REQ-1170 B02_wizard PASS desktop (wizard steps through, 0 console errors, 0 4xx/5xx)
REQ-1170 B03_start PASS desktop (Start Use Case MVP with Genie clicked, 0 console errors, 0 4xx/5xx)
REQ-1170 B04_open_mvp not yet decided: MVP cell stayed "Building..." for the 25 min walk wait; the MVP build job run 106899296570911 (my-uae, go/inspire - MVP - AI001UC010 Group Customers by Buying Behavior - v1) was still RUNNING at 01:41Z (started 01:09Z). The walk FAIL is a timeout, not a product error.
REQ-1170 B05_mvp_page_data and B06_mvp_assets_green not yet decided: they failed in the walk only because B04 never reached Open MVP.
Not walked at laptop yet: B04-B06 (--no-start --vp laptop).
D-33 pending (needs the App for the walk first): App inspire-c98-c104w57r1 (my-uae), App inspire-c98-c104w57 (my-gcp), installer and MVP build jobs, MVP assets.
WAITING 106899296570911 my-uae when TERMINATED: if SUCCESS run mvp.mjs --no-start --vp desktop then --vp laptop (--session 1797632216208220473, via submit_walk.py, --base /Workspace/Users/amr.ali@databricks.com/walks, '--' before walk args) to record B04-B06 at both viewports; if FAILED read its output with a Haiku subagent and record FAIL with the error line; then D-33 cleanup
