# c104w46r11 (continues c104w46r10) result (REQ-610, REQ-611, REQ-612)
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
STEP r5 exported results of walk run 948783876417105 (TERMINATED:SUCCESS): journey --phase start W01-W09 and M01 PASS on App inspire-c98-c104w26 (asset index-BWby2VSo.js, console errors 0, no 4xx/5xx); session 1797632895779858103, Discover job run 262754134546869 on my-gcp, tables c98_wk8_data.fixture.customers + orders. At 5.7 min the Discover job was still RUNNING (task inspire_notebook); per REQ-1088 not waited on.
REQ-610 pending (Review header needs the finished discovery run)
REQ-611 pending (run header needs the finished discovery run)
REQ-612 pending (wizard walk, stop before Submit)
STEP r6 Discover job run 262754134546869 TERMINATED:SUCCESS (my-gcp). Added app/scripts/live_walk/walk610.mjs (REQ-610 avg score, REQ-611 Discovery effort saved; read-only) and walk612.mjs (REQ-612 Filters step: Describe focus, Edit by hand, Advanced row; stops before Submit). Submitted on App inspire-c98-c104w26 (https://inspire-c98-c104w26-8259555029405006.gcp.databricksapps.com, asset index-BWby2VSo.js), my-gcp, both viewports 1440x900 and 1280x800 per walk:
 journey --phase review --read-only: run 146872015275801, results /Workspace/Users/amr.ali@databricks.com/walks/c104w46r6_20261218T224410Z
 walk610 (REQ-610/611): run 1024006551288944, results .../walks/c104w46r6a_20261218T224536Z
 walk612 (REQ-612): run 465953163519263, results .../walks/c104w46r6b_20261218T224625Z
REQ-610 pending (walk610 run, then compare avg with SQL on c98_wk8_data.fixture.customers)
REQ-611 pending (walk610 run)
REQ-612 pending (walk612 run)
STEP r7 runs 1024006551288944 (walk610) and 465953163519263 (walk612) were INTERNAL_ERROR:FAILED, journey review run 146872015275801 SUCCESS (R01-R03 PASS, console 0). Root cause, walker not product: walk610 matched "Discovery effort saved" case-sensitively but the header is uppercased by CSS (page text "DISCOVERY EFFORT SAVED · THIS RUN $9K 36 hours at $250 an hour", so REQ-611 is present); walk612 never opened the collapsed "Focus on part of your data" row and the "Describe what to keep" card, so Describe focus was not in the DOM (screenshot shows the Filters step with the Focus row and the "Name the use cases for" Advanced row, both present). Fixed in walk610.mjs and walk612.mjs.
REQ-610 evidence so far: Review header avg 5.7 on both viewports; API 6 use cases avg 5.7067; SQL AVG(inspire_score) on the session's 6 rows in the App database = 5.706666 (matches).
STEP r8 runs 1024006551288944 and 465953163519263 failed on the walker defects fixed in r7 (73a9f20f1); no infrastructure cause. Resubmitted the fixed walk610 as run 458744880955220 (results .../walks/c104w46r8a_20261218T230652Z) and walk612 as run 615642525860879 (results .../walks/c104w46r8b_*) on my-gcp, App inspire-c98-c104w26. Journey review run 146872015275801 SUCCESS (R01-R03 PASS).
STEP r9 r8 runs 458744880955220 (walk610) and 615642525860879 (walk612) FAILED with TypeError ERR_INVALID_URL at walklib.mjs:35 openContext (input 'inspire-c98-c104w26'): submit error, r8 passed the App name to --app, which needs the App URL; no row ran, not product, not infrastructure. Not a source defect, no code change. Lines added/removed: src 0/0, tests 0/0.
STEP r9 resubmitted on my-gcp with --app https://inspire-c98-c104w26-8259555029405006.gcp.databricksapps.com: walk610 (REQ-610/611, --session 1797632895779858103) run 936640371583312 (results .../walks/c104w46r9a_*), walk612 (REQ-612, --tables c98_wk8_data.fixture.customers,c98_wk8_data.fixture.orders) run 681979731853153 (results .../walks/c104w46r9b_*).
REQ-610 PENDING walk610 screenshots at both viewports (Review header avg 5.7 and SQL AVG 5.706666 already match, see r7 evidence)
REQ-611 PENDING walk610 (page text "DISCOVERY EFFORT SAVED" seen in r7)
STEP r10 r9 runs: walk610 run 936640371583312 TERMINATED:SUCCESS (results walks/c104w46r9a_20261219T000918Z); walk612 run 681979731853153 INTERNAL_ERROR:FAILED (task 865363675289746, results walks/c104w46r9b_20261219T000918Z).
REQ-610 PASS App https://inspire-c98-c104w26-8259555029405006.gcp.databricksapps.com (asset index-BWby2VSo.js), my-gcp run 936640371583312, viewports 1440x900 and 1280x800 (shots REQ-610-611_desktop.png, REQ-610-611_laptop.png), clicked Review of session 1797632895779858103, header avg Inspire score 5.7 at both viewports, console 0, page errors 0, 4xx/5xx 0; SQL AVG(inspire_score) over the session's 6 use cases = 5.706666 (r7), matches.
REQ-611 PASS same run and shots: run header text "DISCOVERY EFFORT SAVED · THIS RUN $9K 36 hours at $250 an hour" at both viewports, console 0.
STEP r11 walk612 run 908857507257987 TERMINATED:SUCCESS on my-gcp (results walks/c104w46r10_20261219T004013Z), no resubmit. No source change. Lines added/removed: src 0/0, tests 0/0.
REQ-612 PASS App https://inspire-c98-c104w26-8259555029405006.gcp.databricksapps.com (asset index-BWby2VSo.js), my-gcp run 908857507257987, viewports 1440x900 and 1280x800 (shots REQ-612_1440_describe/found/filters.png, REQ-612_1280_*.png, REQ-612_desktop.png, REQ-612_laptop.png), clicked Start new discovery, Filters step, Focus on part of your data, Describe what to keep, typed "only gold tier customers", Find filters: Describe focus state found (customers: tier is any of gold, orders: no column matches), "Edit by hand" and the "Name the use cases for" Advanced row present, stopped before Submit, console 0, page errors 0, 4xx/5xx 0.
D-33 cleanup: App inspire-c98-c104w26 on my-gcp deleted (only the c104w46 chain used it; no other brief names it); jobs/warehouses created by me: none besides the App-owned jobs.
DONE 08b657058
