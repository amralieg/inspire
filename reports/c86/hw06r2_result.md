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
hw06r2: start walk run 981899453010039 (my-gcp, journey.mjs --phase start, desktop 1440x900, light): 13/13 rows PASS, 0 console errors, 0 bad responses. Served assets index-DCl4bUAC.js, index-BHxzpTyg.css, ImplementWizard-DhFHSPka.css; built index-DCl4bUAC.js: hash matches. App https://inspire-c98-h479-8259555029405006.gcp.databricksapps.com, build dev febd13410 dry-run rc.9. Raw results reports/c86/hw06r2_start_desktop_results.json.
REQ-1383 PARTIAL W07_domains PASS at 1440x900 (wizard Domains step reached, grouping finished, no 502 on POST /api/inspire/domains/propose, 0 console errors/4xx/5xx), shot reports/c86/shots/REQ-1383_W07_domains_1440x900.png; 1280x800 not yet walked.
Discover session 179770001995143389 launched run 813919129734342 (still RUNNING at 17:15Z; App-SP job active, so no other walk is submitted until it ends).
WAITING 813919129734342 my-gcp when TERMINATED: submit journey.mjs --phase start --vp laptop (tables amrali_wwi.c98_hw06_src.customers,orders) for REQ-1383 at 1280x800, then walkhw06_1378.mjs --session 179770001995143389 (both viewports) via submit_walk.py (--base /Workspace/Users/amr.ali@databricks.com/walks/hw06r2, '--' before script args)
