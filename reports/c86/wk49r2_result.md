# wk49r2 result (REQ-250, REQ-251, REQ-321, REQ-326, REQ-338), continues wk49r1
wk49 lines carried over: Build: dry-run v1.6.2-rc.9 of dev f8b593a78, leak scan 0 hits, nothing published. Installer run 1089151052444530 (my-gcp, catalog amrali_wwi) onto the existing App inspire-c98-c104w58: TERMINATED:SUCCESS. No App or job created by wk49.
Install check (wk49r1): databricks apps get inspire-c98-c104w58 = RUNNING, active deployment 01f1fbeaa2c813ac844652651e154cfb SUCCEEDED 20:29Z, URL https://inspire-c98-c104w58-8259555029405006.gcp.databricksapps.com. Built main bundle in the deployed bundle folder: assets/index-LnQVPQbl.js and assets/index-BHxzpTyg.css.
wk49r2 start: no active run of the App service principal on my-gcp (30 active runs, 0 by the SP). Built main bundle assets/index-LnQVPQbl.js is in both the release zip and the deployed bundle folder. Smoke walk (served hash, both viewports) submitted on my-gcp.
Targeted tests on dev f8b593a78 (local, 3 files): fx71_segment_companions_test, p73_placeholder_default_test, w68b_req326_sql_deploy_busy_test: 17 passed (REQ-250, REQ-251, REQ-326). Needs sqlglot in the test venv.
REQ-250 PENDING targeted tests pass (fx71_segment_companions_test, 17 passed with the other two); live segment-explorer walk needs an MVP build, not yet run
REQ-251 PENDING targeted test p73_placeholder_default_test passes; live page.json App-fit walk not yet run
REQ-326 PENDING targeted test w68b_req326_sql_deploy_busy_test passes; no live surface yet
REQ-321 NOT-WALKABLE suite-fix row, no product surface; evidence is the green suites on dev, node suites to be cited from GitHub CI for this branch (serverless node hold)
REQ-338 NOT-WALKABLE suite-fix row, no product surface; same evidence as REQ-321
Smoke walk submitted on my-gcp: run 280357617784105, results folder /Workspace/Users/amr.ali@databricks.com/walks/wk49r2smoke_20261219T204802Z (served hash vs built index-LnQVPQbl.js, both viewports).
WAITING 280357617784105 my-gcp when the run ends: export the results folder, record served asset hash vs index-LnQVPQbl.js and the 1440x900 / 1280x800 shots, then decide the MVP-build walk for REQ-250/251
