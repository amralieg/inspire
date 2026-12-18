REQ-1283 NOT-WALKABLE scratch/c98_q1283 92c9a45ed DEV-PROVEN 500496db0 (fix, lakebaseEnforce.js) + 000b9d826 (one shared SCOPE_REFUSED regex in apiRefusal.js, used by lakebaseEnforce, ucReads, routePolicy); REQ-1283 is ledger row ISS-C85-01, the same defect as REQ-406. Dev needs no new change.
Root cause: the Unity Catalog table read answered 403 naming a missing OAuth scope of the App's sign-in; the code treated every 403 as a missing grant and showed Permission Required for a non-admin who held ALL PRIVILEGES.
Closing grep: grep -rn SCOPE_REFUSED app/backend/lib shows apiRefusal.js (definition), lakebaseEnforce.js, ucReads.js, routePolicy.js; no other copy of the regex remains.
Test: app/backend/test/w68bAccessSweepLakebase.test.js "a 403 for a missing OAuth scope is not a Permission Required (ISS-C85-01)" plus the must-keep "person without the grant still gets Permission Required".
Fail-before / pass-after (local, node --test, one file): at 500496db0~1 lakebaseEnforce.js 3 pass 1 FAIL (the scope test); on origin/dev 92c9a45ed 4 pass 0 fail.
Serverless run my-aws 691313014376866 (and 138526525920804 with output filtered away): FAIL as infrastructure, every test in the file hits "fetch failed ECONNREFUSED 127.0.0.1:<port>" because the serverless sandbox refuses loopback HTTP to the test's own server; not a code defect, not retried. The proof for this row is the local fail-before/pass-after above.
Live walk: NOT-WALKABLE, a Permission Required for a non-admin needs a low-privilege walk identity and the walk identity reads every object (recorded on REQ-406); the passing test is the proof.
Created assets: workspace folder /Workspace/Users/amr.ali@databricks.com/c98_q1283 on my-aws (app.tgz, job scripts), deleted below if the delete is allowed. No App, job, alert, dashboard or Genie space created.
Cleanup: workspace folder c98_q1283 deleted.
DONE a7a444063
