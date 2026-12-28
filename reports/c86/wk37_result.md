# wk37 (REQ-578 re-walk on a fixed dev build)
Build: dry-run v1.6.2-rc.7 from origin/dev 024397dc8 (no code change). Installed in place onto the existing scratch App on my-gcp (installer run 3491157519334 SUCCESS; App RUNNING, deployment at 19:59:31Z, traffic switched). Built asset hashes: index-BHxzpTyg.css, index-Du3_jRmY.js, index-LnQVPQbl.js (the served hash is compared in the walk's served_assets.txt).
Fixture: a scratch schema with customers (200 rows) and orders (1000 rows); the App service principal already holds catalog-level read grants.
Start walk (walk578.mjs --phase start) submitted: run 1111535320811110 on my-gcp.
WAITING 1111535320811110 my-gcp export the walk results folder, compare served_assets.txt with the built hashes, run the review phase with the session id from results.json, write one REQ-578 line, delete the fixture schema and walk jobs
