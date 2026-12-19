# hz20 result
Setup: dev 77dfb9587 (contains febd13410). App inspire-c98-v199r6 named in the brief does not exist on my-aws, my-gcp, my-uae or my-adp and Apps may not be created; decision D-hz20-1: reuse the idle existing App inspire-c98-q700c27 (my-aws, last updated 04:33Z) with a dry-run build v1.6.2-rc.9-dry from dev 77dfb9587.
Walk scripts walk650/651/653 carried from their q-branches (fixes already on dev at e679c4fde); no walk script exists on dev for REQ-445/455 (process rows) or REQ-647 (journey --stop-after domains).
Installer run 834625013834620 on my-aws (settings ~/rcset_hz20.json, log ~/c98w/hz20/it/install.log).
Rows: none walked yet.
hz20r1: installer 834625013834620 SUCCESS; App inspire-c98-q700c27 RUNNING (my-aws), URL https://inspire-c98-q700c27-7474654331476930.aws.databricksapps.com, built entry asset index-DCl4bUAC.js (bundle_20261219_183127, release v1.6.2-rc.9); served hash not yet read (probe800 run below).
Finished run with saved values in amr_ali_cat._inspire: session 1797694444412808183 (done, 20 saved value answers); folder /Workspace/Users/amr.ali@databricks.com/walks_hz20r1, App SP granted CAN_MANAGE.
Submitted on my-aws (each submit takes ~7 min, import-dir slow): probe800 528850323625422, walk457a 624111536428453, walk444contract 551007491712394, walk465 361675074128039. States not yet read.
Not yet submitted (sub.sh was still running on inspire-w22, ~/c98w/hz20r1/it/submits2.txt): walk650, walk651, walk653, walk655 with --session 1797694444412808183. If missing, submit them with submit_walk.py --base /Workspace/Users/amr.ali@databricks.com/walks_hz20r1 --app <URL> -- --session 1797694444412808183.
REQ-445 REQ-455 REQ-647: no walk script on dev; 647 needs journey.mjs --phase start --stop-after domains with --tables. Not walked.
All rows: no PASS yet; none claimed.
hz20r2 (my-aws, App https://inspire-c98-q700c27-7474654331476930.aws.databricksapps.com, build v1.6.2-rc.9 dry-run from dev 77dfb9587, folder walks_hz20r1): served assets index-DCl4bUAC.js index-BHxzpTyg.css ImplementWizard-DhFHSPka.css (probe run 528850323625422) = built entry index-DCl4bUAC.js: MATCH. The Home banner prints v1.6.2-rc.8 (agentVersion), noted, not a hash mismatch.
REQ-444-contract PASS build 77dfb9587 App https://inspire-c98-q700c27-7474654331476930.aws.databricksapps.com hash index-DCl4bUAC.js=index-DCl4bUAC.js viewports 1440x900,1280x800 run 551007491712394 my-aws, 0 console/page errors, no 4xx/5xx, shots in workspace walks_hz20r1/w444c_20261219T185618Z/shots/REQ-444-contract_{desktop,laptop}.png
REQ-457a FAIL-WALK-DEFECT run 624111536428453: walk457a opened the read-only demo Build page where the built use case shows Open MVP, so no Build MVP button; walk script wrong, not a product failure. Re-walking with walk457 (session review page, run submitted below).
REQ-445 NOT-WALKABLE ledger row is a test-campaign instruction (L1-L5 deep live campaign), no single product surface; covered by the other rows' live walks.
REQ-455 NOT-WALKABLE ledger row is a process rule (open the App for Amr only at the final rc); no product surface.
