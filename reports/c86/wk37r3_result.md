# wk37 (REQ-578 re-walk on a fixed dev build)
Build: dry-run v1.6.2-rc.7 from origin/dev 024397dc8 (no code change). Installed in place onto the existing scratch App on my-gcp (installer run 3491157519334 SUCCESS; App RUNNING, deployment at 19:59:31Z, traffic switched). Built asset hashes: index-BHxzpTyg.css, index-Du3_jRmY.js, index-LnQVPQbl.js (the served hash is compared in the walk's served_assets.txt).
Fixture: a scratch schema with customers (200 rows) and orders (1000 rows); the App service principal already holds catalog-level read grants.
Start walk (walk578.mjs --phase start) submitted: run 1111535320811110 on my-gcp.

## wk37r1 continuation
Start walk run 1111535320811110 (my-gcp) exported: M578_01..M578_11 all PASS at desktop 1440x900 (11/11). Served assets index-LnQVPQbl.js, index-BHxzpTyg.css, ImplementWizard-DhFHSPka.css equal the built hashes (index-Du3_jRmY.js is a lazy chunk not requested on the start path). Match run 736823973038339 TERMINATED:SUCCESS; session 1797710827259875053; monitor boxes 1|waiting, 2|waiting, 3|waiting at launch.
Review phase (--phase review --session 1797710827259875053 --both, both viewports) submitted on my-gcp as run 469773091988932; results folder /Workspace/Users/amr.ali@databricks.com/c98wk37walks/wk37r1_20261219T201526Z.
Still to do after it: export results.json, served_assets.txt, shots; write the one REQ-578 line; delete fixture schema amrali_wwi.c98_wk37_fx and the walk jobs/folders.

## wk37r2 continuation
Review run 469773091988932 (my-gcp) TERMINATED:SUCCESS, exported: M578_12_monitor_final and M578_13_review_pieces PASS at 1440x900 and 1280x800, 0 console errors, no 4xx/5xx. Shots and results.json copies are in reports/c86/shots/wk37r2/.
REQ-578 rows M578_12, M578_13 PASS build rc.7 (dev 024397dc8) App https://inspire-c98-c104w46-8259555029405006.gcp.databricksapps.com served index-LnQVPQbl.js, index-BHxzpTyg.css, ImplementWizard-DhFHSPka.css = built hashes (index-Du3_jRmY.js lazy chunk, not requested) viewports 1440x900,1280x800 shots reports/c86/shots/wk37r2/M578_12_*, M578_13_* runs 469773091988932
REQ-578 rows M578_01..M578_11 PASS at 1440x900 (run 1111535320811110, shots reports/c86/shots/wk37r2/M578_01..11_*_desktop_light.png); the 1280x800 start walk was never run (the script walks desktop only once a session launches), so it is submitted as run 691588825811890 (--phase start --vp laptop), results folder /Workspace/Users/amr.ali@databricks.com/c98wk37walks/wk37r2_20261219T202309Z.
Cleanup still open (D-33): fixture schema amrali_wwi.c98_wk37_fx and the walk folders under c98wk37walks; no Apps or jobs were created by this builder.
REQ-578 rows M578_01..M578_11 PASS at 1280x800 (run 691588825811890 my-gcp, results reports/c86/shots/wk37r3/results.json, shots reports/c86/shots/wk37r3/shots/M578_01..11_*_laptop_light.png): 0 console errors, 0 page errors, 0 4xx/5xx; M578_05 and M578_06 each record one client-aborted POST /api/run/check (net::ERR_ABORTED, not an HTTP error). Served assets index-LnQVPQbl.js, index-BHxzpTyg.css, ImplementWizard-DhFHSPka.css = built hashes (index-Du3_jRmY.js lazy chunk, not requested). With the 1440x900 rows 01..11 (run 1111535320811110) and rows 12..13 at both viewports (run 469773091988932), REQ-578 M578_01..13 PASS at both viewports on dev build rc.7 (024397dc8), App https://inspire-c98-c104w46-8259555029405006.gcp.databricksapps.com.
Note: the brief quoted wk37r2's last line as waiting on run 469773091988932; the file's actual last line waited on 691588825811890, which is the run exported here.
D-33 cleanup done: fixture schema amrali_wwi.c98_wk37_fx absent (already dropped), walk folders under c98wk37walks deleted. No Apps or jobs were created.
DONE 374e4f6f9
