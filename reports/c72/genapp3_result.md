REQ-445.uninstall FAIL walk never reached an uninstall: the App refused the confirm with 403 (run 419744662408768 failed on environment, rerun 1073447182232542 captured the 403 body); the uninstall job was never queued
REQ-800 FAIL uninstall unproven: same 403; install/run parts as in c71 genapp2 result
REQ-800.leftovers.post app inspire-student-club-event LEFT (apps get: RUNNING/ACTIVE; never uninstalled)
REQ-800.leftovers.post job 807289330799375 LEFT (jobs get: "MVP - AI001UC006 ... v1")
REQ-800.leftovers.post job 767341283387183 LEFT (jobs get: run-level job still present)
REQ-800.leftovers.post genie space 01f1f7696e0919e8ad8f4d54e8eaaead LEFT (GET /api/2.0/genie/spaces/<id> returned the space)
REQ-800.leftovers.post warehouse b00d5326d5075fa1 LEFT (warehouses get: inspire-gen-c70-wh RUNNING; likely the scratch App's own)
REQ-800.leftovers.post schema tables BLOCKED not inventoried before uninstall (catalog unknown); nothing uninstalled, so nothing to compare
C72-GENAPP-UNINSTALL-HANG (High) ROOT CAUSE: not a product uninstall hang. Uninstall is managers-only (routePolicy.js: POST /api/inspire/implement/submit, managersWhen asksUninstall). The walk SP (inspire_test_nonadmin) has only CAN_USE (group users) on inspire-gen-c70, so submit returns 403 {"error":"Only an App manager can uninstall an MVP. You need CAN MANAGE on the inspire-gen-c70 App..."}. Harness life.mjs then polled 20 min for "Uninstalled" and the job retried (run 631912384544320 attempt 1), doubling the hang. Run 631912384544320 cancelled (only that run). Fix on harness: fail fast on a 403/401 from submit (reports/c72/genapp3_life_failfast.mjs, poll 3 s). Needs: CAN_MANAGE for the walk SP on the scratch App (grant denied to this agent by the permission classifier; see genapp3_amr-asks.sh). Unverified: whether the UI shows the refusal to the user or silently sits (page text after 20 min had no error line) - ISSUE Medium to check.
NOT DONE: uninstall itself, leftover comparison after a real uninstall, UI refusal message check.
BLOCKED needs CAN_MANAGE grant for walk SP on inspire-gen-c70 (amr-asks.sh)
