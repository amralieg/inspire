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
WAITING 528850323625422,624111536428453,551007491712394,361675074128039 my-aws read results.json in each RESULTS folder (shots, served hash vs index-DCl4bUAC.js), submit the four unsubmitted walks, then record one line per row
