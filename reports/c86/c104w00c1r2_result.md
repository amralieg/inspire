REQ-048 BLOCKED-DECIDED out of RC scope by decision D-NO30M (30M-row scheduled run not walkable); no walk
REQ-101 BLOCKED walk pending: build installed, row walk not yet run (needs MVP build); see Progress
REQ-130 BLOCKED walk pending: build installed, row walk not yet run (needs MVP build); see Progress
REQ-133 BLOCKED walk pending: build installed, row walk not yet run (needs MVP build); see Progress
REQ-152 BLOCKED walk pending: build installed, row walk not yet run (needs MVP build); see Progress
REQ-1471 BLOCKED walk pending: build installed, row walk not yet run (needs MVP build); see Progress
Progress: dry-run release v1.6.2-rc.1 built (0 leak hits) from c104w00 branch base; installed on my-gcp scratch App inspire-c98-c104w00c1 (https://inspire-c98-c104w00c1-8259555029405006.gcp.databricksapps.com), catalog c98_wk8_inst, installer run 1100866738687357 SUCCESS (first run 324814305072049 failed: App compute slow to start, rerun after ACTIVE). App state RUNNING. Smoke walk (1440x900, 1280x800, wizard-skipped check) run 705005876361090 results in /Workspace/Users/amr.ali@databricks.com/c98c104w00c1walks/c104w00c1_20261219T062557Z.
Created, owed D-33 cleanup: App inspire-c98-c104w00c1, workspace folder c98c104w00c1, installer job runs, walk folder c98c104w00c1walks.
SMOKE PASS: run 705005876361090 (my-gcp), 8 HOME rows 1440/1280/wide/phone x light/dark, 0 console errors, 0 4xx/5xx, App https://inspire-c98-c104w00c1-8259555029405006.gcp.databricksapps.com
SETUP-SKIP PASS: run 590194910168435 (my-gcp), desktop+laptop, /api/defaults envSkipsSetupWizard=true, no Setup Wizard text, served asset index-BWby2VSo.js, 0 console errors, 0 4xx/5xx
Fixture created (D-33 owed): schema c98_wk8_inst.c98_c104w00c1r1_fx (tables customers, orders), grants to App SP
Run 981082081285902 (my-gcp) FAIL at W03_data: "table not listed ... customers after 60000 ms; rows under its schema: none". Root cause (infrastructure, not product): the walk runs as service principal inspire_test_nonadmin and /api/tables lists only what the person can read (SEC-01); the fixture schema was granted to the App SP only. Fixed by granting USE_CATALOG on c98_wk8_inst and USE_SCHEMA, SELECT on c98_wk8_inst.c98_c104w00c1r1_fx to the walk SP (scratch objects owned by this identity). No app code change.
Resubmitted: journey --phase start run 465379472727983 (my-gcp), results in /Workspace/Users/amr.ali@databricks.com/c98c104w00c1walks/c104w00c1r2_20261219T064923Z
WAITING 465379472727983 my-gcp export results, read session id from results.json, run journey --phase review --session <id>, mvp.mjs build, row walks REQ-101/130/133/152/1471, then D-33 cleanup (App inspire-c98-c104w00c1, schema c98_wk8_inst.c98_c104w00c1r1_fx, folders c98c104w00c1, c98c104w00c1walks)
