# wk37 (REQ-578 re-walk on a fixed dev build)
Build: dry-run v1.6.2-rc.7 from origin/dev 024397dc8 (no code change). Installed in place onto the existing scratch App on my-gcp (installer run 3491157519334 SUCCESS; App RUNNING, deployment at 19:59:31Z, traffic switched). Built asset hashes: index-BHxzpTyg.css, index-Du3_jRmY.js, index-LnQVPQbl.js (the served hash is compared in the walk's served_assets.txt).
Fixture: a scratch schema with customers (200 rows) and orders (1000 rows); the App service principal already holds catalog-level read grants.
Start walk (walk578.mjs --phase start) submitted: run 1111535320811110 on my-gcp.

## wk37r1 continuation
Start walk run 1111535320811110 (my-gcp) exported: M578_01..M578_11 all PASS at desktop 1440x900 (11/11). Served assets index-LnQVPQbl.js, index-BHxzpTyg.css, ImplementWizard-DhFHSPka.css equal the built hashes (index-Du3_jRmY.js is a lazy chunk not requested on the start path). Match run 736823973038339 TERMINATED:SUCCESS; session 1797710827259875053; monitor boxes 1|waiting, 2|waiting, 3|waiting at launch.
Review phase (--phase review --session 1797710827259875053 --both, both viewports) submitted on my-gcp as run 469773091988932; results folder /Workspace/Users/amr.ali@databricks.com/c98wk37walks/wk37r1_20261219T201526Z.
Still to do after it: export results.json, served_assets.txt, shots; write the one REQ-578 line; delete fixture schema amrali_wwi.c98_wk37_fx and the walk jobs/folders.
WAITING 469773091988932 my-gcp export the results folder wk37r1_20261219T201526Z (results.json, served_assets.txt, shots), compare served_assets.txt with built hashes index-BHxzpTyg.css/index-Du3_jRmY.js/index-LnQVPQbl.js, write one REQ-578 line, delete the fixture schema and walk jobs
