# hw06 (REQ-1378, REQ-1383)

Branch scratch/c98_hw06 from origin/dev febd13410. Dry-run release v1.6.2-rc.9-dry built (app sha 7b1f8cc274e5 zip, assets sha256 7a61d4be...), installer run 65410110001786 on my-gcp targeting App inspire-c98-h479 (installer submitted 16:52:25Z, still RUNNING at 16:57Z).
Fixture schema amrali_wwi.c98_hw06_src (customers, events, orders, products); App SP granted USE CATALOG on amrali_wwi and USE SCHEMA, SELECT, READ_METADATA on the schema.
Walk script for REQ-1378 added: app/scripts/live_walk/walkhw06_1378.mjs (needs --session of a finished run; REQ-1383 uses journey.mjs --phase start, row W07_domains).
No row walked yet. Created so far (D-33 cleanup): fixture schema amrali_wwi.c98_hw06_src (drop before DONE); no Apps, jobs, alerts, dashboards or Genie spaces.
Next: when run 65410110001786 is SUCCESS, confirm databricks apps get RUNNING, compare served asset hash to the build, submit the walks on my-gcp.
hw06r1: installer run 65410110001786 SUCCESS; App inspire-c98-h479 RUNNING (apps get, deployment 01f1fbcd33c61fa98726cfce8572b357, my-gcp). Built asset index-DCl4bUAC.js (installed bundle index.html); served hash is checked by the walk via --build index-DCl4bUAC.js. No App-SP job was running at submit.
REQ-1383 start walk (journey.mjs --phase start, tables amrali_wwi.c98_hw06_src.customers,orders) submitted on my-gcp as run 981899453010039; results /Workspace/Users/amr.ali@databricks.com/walks/hw06r1/hw06r1_20261219T170316Z.
Not yet walked: REQ-1378 (needs a finished run session id from a Discover run; walkhw06_1378.mjs ready).
Created (D-33): fixture schema amrali_wwi.c98_hw06_src (drop before DONE); no Apps, jobs, alerts, dashboards or Genie spaces.
WAITING 981899453010039 my-gcp when TERMINATED: export results folder, record served hash vs index-DCl4bUAC.js and the W07_domains row (REQ-1383) with shots, then take the Discover session id and submit walkhw06_1378.mjs --session <id> via submit_walk.py
