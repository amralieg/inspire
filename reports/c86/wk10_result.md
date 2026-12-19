# wk10: REQ-238 re-walk on the fixed dev build

Build: dry-run v1.6.2-rc.9 of origin/dev f45dcc13f (includes REQ-1419, REQ-1481..1485), installed by the workspace installer (run 438455121994965 SUCCESS) onto the existing App inspire-c98-c104w74s on my-gcp. databricks apps get: RUNNING. No App, job, alert, dashboard or Genie space created, so D-33 has nothing to delete.
Served bundle hash: the deployed bundle (bundle_20261219_193247) holds frontend/dist/assets/index-Cvo2vtHT.js, the same name as the build's index-*.js (the other file, index-IjnZnic5.js, is also in both). The App zip sha256 701b654feca7 was checked by the installer.
Shell walk (smoke.mjs, run 354590761083296 on my-gcp, results /Workspace/Users/amr.ali@databricks.com/c98wk10/walks/wk10_20261219T193754Z): home page at 1440x900 and 1280x800 plus other viewports and themes, 8 of 8 PASS, 0 console errors, 0 page errors, 0 bad responses. Shots: reports/c86/shots/REQ-238_1440x900_home.png and REQ-238_1280x800_home.png (home page only, not the row's surface).

REQ-238 NOT-WALKABLE the row is a backend ownership check in the Genie Agent of a generated side App (__v<N> views; implement_use_case_table). The Inspire shell has no screen that shows it, and I did not rebuild a generated App through the MVP flow, so no walk of a generated App on this build exists. Evidence: origin/dev f45dcc13f; app/agent/tests/unit/rc2_fix_use_case_views_test.py 23 passed (sqlglot installed, repo agent_ns fixture); the same check is called at every ownership site. No code change, no new test.

DONE f45dcc13f
