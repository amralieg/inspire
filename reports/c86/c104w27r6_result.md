# c104w27r5 result (continues c104w27r4) (REQ-1403, REQ-1408, REQ-1414, REQ-1416, REQ-1417)

c104w27r1 row lines: none (it only submitted the installer; no row was walked).
c104w27r1 installer run 153683657928249 on my-gcp: FAILED, infrastructure (App compute stayed STARTING for 5 minutes; no product error). Resubmitted once on another profile.
Build: dry-run v1.6.2-rc.9 of branch HEAD 354cd64c1 (origin/dev d136a950c plus docs), my-uae, nothing published. Scratch App inspire-c98-c104w27r2 in existing catalog amrali_semunity (no catalog created). Installer run 1095305914409254.
Created (D-33 cleanup pending): App inspire-c98-c104w27r2 (my-uae), old App inspire-c98-c104w27r1 (my-gcp, from r1).

c104w27r2 row lines: none (no row walked yet). Its installer run 1095305914409254 on my-uae ended SUCCESS; App inspire-c98-c104w27r2 is RUNNING (deployment SUCCEEDED).
c104w27r3: submitted the start walk (journey.mjs --phase start: wizard check W01.., Discover launch on amrali_wwi.sales customers, customercategories, buyinggroups) as serverless run 7515810225381 on my-uae; results folder /Workspace/Users/amr.ali@databricks.com/walks_c104w27r3/c104w27r3_20261218T211654Z.
Created (D-33 cleanup pending): App inspire-c98-c104w27r2 (my-uae), old App inspire-c98-c104w27r1 (my-gcp), walk run 7515810225381.

c104w27r4: start walk run 7515810225381 on my-uae ended SUCCESS (rc=0). Build v1.6.2-rc.9 dry-run, App https://inspire-c98-c104w27r2-3642885996758754.14.azure.databricksapps.com, served assets index-BWby2VSo.js / index-BHxzpTyg.css.
WIZARD-SKIPPED PASS: the walk opened /#/start straight to the Start step (W01) with no setup wizard; J01 home, J02 get started, W01-W09 all PASS at desktop 1440x900 light, 0 console errors, 0 page errors, 0 4xx/5xx. Shots in the run's results folder (J01..W09, M01).
Discover launched on amrali_wwi.sales (customers, customercategories, buyinggroups): session 1797628772324390582, job run 1064132680493962, RUNNING at last check (my-uae).
Rows REQ-1403, REQ-1408, REQ-1414, REQ-1416, REQ-1417: not yet walked (need Discover to finish; REQ-1408/1414/1416 then need an MVP build run). 1280x800 not yet walked.
Created (D-33 cleanup pending): App inspire-c98-c104w27r2 (my-uae), old App inspire-c98-c104w27r1 (my-gcp), walk run 7515810225381, Discover run 1064132680493962.
c104w27r5: Discover run 1064132680493962 ended SUCCESS on my-uae; review walks submitted at both viewports (runs 627051278358388 desktop, 857109041073944 laptop).
WAITING 627051278358388,857109041073944 my-uae when both end: fetch results folder walks_c104w27r5, record review rows, then submit the MVP build and the REQ-1408/1414/1416 walks

c104w27r6: review walks 627051278358388 (desktop 1440x900) and 857109041073944 (laptop 1280x800) ended SUCCESS on my-uae, session 1797628772324390582 (13 use cases), App inspire-c98-c104w27r2, build v1.6.2-rc.9 dry-run. R01_list, R02_detail, R03_value: PASS at both viewports, 0 console errors, 0 page errors, 0 4xx/5xx, shots in walks_c104w27r5 folders ...T214621Z (desktop) and ...T214651Z (laptop). A third folder (...T214549Z, start phase without --tables) FAILed W03 with "got 0 readable tables": a walk-argument slip, not a product defect (r4's start walk passed W01-W09 with tables).
REQ-1403 / REQ-1417 (wizard skipped, Discover launch, review surfaces): PASS desktop only so far (start walk 7515810225381 W01-W09, review R01-R03 both viewports); the 1280x800 start walk is still to run.
REQ-1408 / REQ-1414 / REQ-1416: BLOCKED until the MVP build finishes; MVP build walk (mvp.mjs, desktop, session 1797628772324390582) submitted as serverless run 29831390428541 on my-uae, results folder walks_c104w27r6/c104w27r6_20261218T215623Z.
Created (D-33 cleanup pending): App inspire-c98-c104w27r2 (my-uae), old App inspire-c98-c104w27r1 (my-gcp), runs 7515810225381, 1064132680493962, 627051278358388, 857109041073944, 29831390428541, and any MVP build job it starts.
WAITING 29831390428541 my-uae when it ends: fetch walks_c104w27r6/c104w27r6_20261218T215623Z, record B-rows, then walk REQ-1408/1414/1416 on the built MVP at both viewports (mvp.mjs --no-start --vp laptop for laptop), then D-33 cleanup
