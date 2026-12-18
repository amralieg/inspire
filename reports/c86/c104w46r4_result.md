# c104w46r4 (continues c104w46r3) result (continues c104w46r2) (REQ-610, REQ-611, REQ-612)
Branch scratch/c98_c104w46r3 from origin/dev a02fed1a7. No source change. Lines added/removed: src 0/0, tests 0/0.
FINDING the brief's App inspire-c98-c104w26s does not exist on my-gcp: c104w26sr3 deleted it (D-33) and its jobs; discovery runs 115772033247803 and 1092672878936252 are SUCCESS but belong to the deleted App SP (e02e9294), so no Review page or run header remains for them.
SUBSTITUTE App inspire-c98-c104w26 (RUNNING, SP 2ec78bd0 already holds SELECT/USE on c98_wk8_data, no grant made by me). Its deployed bundle has the REQ-610/611/612 code (frontend assets index-BWby2VSo.js, same hash as the v1.6.2-rc.9 build; ResultsPage avgInspire, "Discovery effort saved", Edit by hand, Advanced present in the dist).
STEP journey.mjs --phase start --tables c98_wk8_data.fixture.customers submitted on my-gcp: walk run 477467983271701, results /Workspace/Users/amr.ali@databricks.com/walks/c104w46r3_20261218T221811Z. It starts one Discover plan on c98_wk8_data.fixture.customers only.
REQ-610 pending (needs the finished run's Review header)
REQ-611 pending (needs the finished run's run header)
REQ-612 pending (wizard walk after the run is started)
FINDING r4: run 477467983271701 failed (walk tasks 964953655205557, 931355002263186): journey.mjs W03_data FAIL, walker requires at least 2 readable tables (tablesGuard) and the brief gave 1; walker input error, not infrastructure or product. W01/W02 PASS, no console errors. No resubmit on another profile needed.
STEP resubmitted on my-gcp with --tables c98_wk8_data.fixture.customers,c98_wk8_data.fixture.orders (the SP can read the schema; customers stays the table compared with SQL): walk run 948783876417105, results /Workspace/Users/amr.ali@databricks.com/walks/c104w46r4_20261218T222553Z. App inspire-c98-c104w26 RUNNING, not deleted.
REQ-610 pending (Review header needs the finished discovery run)
REQ-611 pending (run header needs the finished discovery run)
REQ-612 pending (wizard walk)
WAITING 948783876417105 my-gcp export the results folder, read the discovery job run id and session id from results.json, wait for the discovery job to finish, then walk journey --phase review plus a REQ-610/611/612 row walk at 1440x900 and 1280x800 and compare one number with SQL
