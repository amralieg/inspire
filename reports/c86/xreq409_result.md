# xreq409 result (REQ-409)
REQ-409 DUPLICATE scratch/c98_xreq409 3814bbfd0 superseded by REQ-418 (D-SL-10B, D-SL-11): commit 759a0c82d on origin/dev removed run-as-me; Inspire reads, checks and launches as the App service principal, so a non-installer can start Discover/Build and the Genie Code check uses the run identity. Same conclusion as earlier builders q409 (849c715), q409g6 (845405a68), q409g7 (e8cb59621), q409n (ae63767c3).
Closing grep on origin/dev 3814bbfd0 (excluding tests, docs, reports, node_modules): INSPIRE_RUN_AS_PERSON|runAsRuns|run_as = bool|runAsUnchecked -> 0 hits.
Replacement coverage on dev: app/backend/test/spIdentity.test.js and installer ServicePrincipalOnlyTest. Not re-run: serverless node suites are on the D-G13-14 hold; GitHub CI covers them.
Live walk: NOT-WALKABLE (the mode REQ-409 describes no longer exists; identity behaviour belongs to the REQ-418 walk). No App, job, alert, dashboard or Genie space created (D-33: nothing to delete). No code change: 0 lines added/removed in src and tests.
Ledger note: close REQ-409 as superseded by REQ-418; ledger not edited.
DONE 3814bbfd0
