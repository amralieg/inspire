# walkc47b: live walks REQ-C47-004, REQ-800 W09 and vibe-adds-feature on pinned build v1.6.2 (dev c7841cd1b)
App https://inspire-c81-walkc47-8259555029405006.gcp.databricksapps.com (my-gcp), install run 387789912250740 TERMINATED SUCCESS, App state RUNNING.
PROBE-wizard-skipped PASS probe run 1005965625186238: GET /api/defaults 200 envSkipsSetupWizard=true autoSetup=true agentVersion=v1.6.2; home loads at /#/home with no setup wizard
PROBE-asset-hash PASS probe run 1005965625186238: served index-CJWa6a3o.js + index-DW2VG1eW.css (+ImplementWizard-DhFHSPka.css); git ls-tree c7841cd1b app/frontend/dist/assets has exactly index-CJWa6a3o.js and index-DW2VG1eW.css
Earlier W09 attempt (runs 311357896312361, 207687265396543) FAIL at W03: whi_src tables showed "cannot read this yet"; fixed by GRANT USE CATALOG/USE SCHEMA/SELECT/READ VOLUME to the App SP and the walk SP on the scratch schema (own attempt, SUCCEEDED).
REQ-800-W09 PASS 1440x900 walk run 327364117007537: wizard W01-W08 then Start -> /#/monitor/17973330195833472/32336776412678, GET /api/inspire/value/answers 200, 0 console errors, 0 4xx/5xx; shot reports/c75/walkc47b_W09_launch_1440x900.png; build v1.6.2 c7841cd1b, App URL above
REQ-800-W09 PASS 1280x800 walk run 749627474394284: same clicks -> /#/monitor/1797332987662926390/630586483587197, value/answers 200, 0 errors; shot reports/c75/walkc47b_W09_launch_1280x800.png
Note: the 1440x900 Discover run 32336776412678 was cancelled (duplicate); the 1280x800 Discover run 630586483587197 (session 1797332987662926390) is kept to produce a session for the MVP rows.
