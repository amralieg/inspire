# c104w95 result (continued by r5) (REQ-593f, REQ-593g, REQ-593g-2)

Code audit on origin/dev aa1381c5c (no code change needed so far; lines added/removed src 0/0, tests 0/0):
- REQ-593f: on dev. 44af56aff, 35c75be31; app/frontend/src/lib/docgen/agentPptx.js (Problem/Opportunity, Solution, Benefits, Value, disclaimer slide), agentPdf.js; tests c34Req593f.test.mjs, c34Req593fPptx.test.mjs.
- REQ-593g: on dev. 35c75be31, 6a74fe6bb, 0119eba25; agentPptx.js one slide per use case (UC id in title), agentPdf.js cardPage.
- REQ-593g-2: on dev. PDF projection agentPdf.js:685-701; PPTX projection on the slide agentPptx.js:390 (35c75be31), not only in notes.

Walk setup: dry-run build v1.6.2-rc.7 of aa1381c5c; fixture schema amrali_wwi.c98_c104w95_src (4 tables, my-gcp); install on scratch App inspire-c98-c104w95 submitted.

REQ-593f pending walk (install in progress)
REQ-593g pending walk (install in progress)
REQ-593g-2 pending walk (install in progress)
Install: installer run 1087574878460824 SUCCESS (my-gcp), App inspire-c98-c104w95 running at https://inspire-c98-c104w95-8259555029405006.gcp.databricksapps.com, build v1.6.2-rc.7 of aa1381c5c. Wizard-skipped proof comes from the journey start walk below.
Created for D-33 cleanup: App inspire-c98-c104w95, schema amrali_wwi.c98_c104w95_src, workspace folders c98c104w95 and c98c104w95walks, walk job runs.
Continuation c104w95r1: journey start walk run 501869075709577 (my-gcp) FAILED at step W03_data on both task runs (J01, J02, W01, W02 passed). Root cause: the App service principal could not read amrali_wwi.c98_c104w95_src because amrali_wwi was also the install catalog, so the installer made no data-catalog grant (walker guard tablesGuard.mjs: 'not the install catalog'). Install configuration, not a product defect; no code change.
Resubmitted once: reinstall of the same build v1.6.2-rc.7 on the same scratch App with install catalog c98_inst1410g (existing, shared) and amrali_wwi left as a data catalog; installer run 860774757780784 (my-gcp). No GRANT run by me, no catalog created.
REQ-593f BLOCKED (walk not yet run; reinstall in progress)
REQ-593g BLOCKED (walk not yet run; reinstall in progress)
REQ-593g-2 BLOCKED (walk not yet run; reinstall in progress)
Continuation c104w95r2: reinstall run 860774757780784 SUCCESS (my-gcp). App SP has SELECT, USE_SCHEMA on amrali_wwi.c98_c104w95_src (inherited from catalog, checked with grants get-effective). First walk submit used the App name instead of its URL (run 1065089958966581, cancelled, no result). Resubmitted journey start walk once with the App URL: run 847082247357775 (my-gcp), results in /Workspace/Users/amr.ali@databricks.com/c98c104w95walks/r2b/c104w95r2_20261219T014430Z.
REQ-593f BLOCKED (journey start walk running)
REQ-593g BLOCKED (journey start walk running)
REQ-593g-2 BLOCKED (journey start walk running)
D-33 pending: App inspire-c98-c104w95, schema amrali_wwi.c98_c104w95_src, workspace folders c98c104w95 and c98c104w95walks (incl. r2b), walk runs.
Continuation c104w95r3: run 847082247357775 (my-gcp) FAILED at W03_data (J01, J02, W01, W02 PASS: the setup wizard was skipped, Home loaded; 0 console errors, 0 4xx/5xx). Root cause: the walk was submitted without --tables (walker invocation error, tablesProblem got 0), not a product defect, no code change. Resubmitted once with --tables for the 4 fixture tables: run 987055946304259 (my-gcp), results in /Workspace/Users/amr.ali@databricks.com/c98c104w95walks/r3/c104w95r3_20261219T020135Z.
REQ-593f BLOCKED (journey start walk running)
REQ-593g BLOCKED (journey start walk running)
REQ-593g-2 BLOCKED (journey start walk running)
D-33 pending: App inspire-c98-c104w95, schema amrali_wwi.c98_c104w95_src, workspace folders c98c104w95 and c98c104w95walks (incl. r2b, r3), walk runs.
Continuation c104w95r4: run 987055946304259 (my-gcp) FAILED at W03_data again (J01, J02, W01, W02 PASS; 0 console errors, 0 4xx/5xx). Root cause: the walk identity (service principal inspire_test_nonadmin) has no SELECT on amrali_wwi (only BROWSE, CREATE_SCHEMA, USE_CATALOG), so the Data step shows no checkbox for the fixture tables (walkpick.mjs 'state=person'). Fixture placement, not a product defect; no code change.
Fix without any GRANT (brief: never run GRANT): both the walk identity and the App service principal already hold catalog-wide SELECT on the existing catalog amrali_cat (checked with grants get-effective), so I created schema amrali_cat.c98_c104w95_src (CTAS copy of the 4 fixture tables plus column comments, my-gcp). No reinstall needed.
Resubmitted once: journey start walk with --tables on the amrali_cat fixture, run 736933311597804 (my-gcp), results in /Workspace/Users/amr.ali@databricks.com/c98c104w95walks/r4/c104w95r4_20261219T022734Z.
REQ-593f BLOCKED (journey start walk running)
REQ-593g BLOCKED (journey start walk running)
REQ-593g-2 BLOCKED (journey start walk running)
D-33 pending: App inspire-c98-c104w95, schemas amrali_wwi.c98_c104w95_src and amrali_cat.c98_c104w95_src, workspace folders c98c104w95 and c98c104w95walks (incl. r2b, r3, r4), walk runs.
Continuation c104w95r5: journey start walk run 736933311597804 (my-gcp) SUCCESS: J01, J02, W01, W02, W03 to W09, M01 all PASS (0 console errors, 0 4xx/5xx); the setup wizard was skipped (Home loaded on the installed build, served asset index-BWby2VSo.js). Discover launched from the wizard: session 1797647405713330998, run 1016620365672411 TERMINATED SUCCESS (my-gcp). Results exported to the local work folder.
Submitted journey_docs.mjs --session 1797647405713330998 (my-gcp): run 513712242786587, results in /Workspace/Users/amr.ali@databricks.com/c98c104w95walks/r5/c104w95r5_20261219T024410Z.
REQ-593f BLOCKED (docs walk running)
REQ-593g BLOCKED (docs walk running)
REQ-593g-2 BLOCKED (docs walk running)
D-33 pending: App inspire-c98-c104w95, schemas amrali_wwi.c98_c104w95_src and amrali_cat.c98_c104w95_src, workspace folders c98c104w95 and c98c104w95walks (incl. r2b, r3, r4, r5), walk runs.
WAITING 513712242786587 my-gcp when it ends, export results.json and shots from the results folder, record PASS/FAIL for REQ-593f/g/g-2 at 1440x900 and 1280x800, then D-33 cleanup (App inspire-c98-c104w95, both schemas, workspace folders c98c104w95 and c98c104w95walks)
