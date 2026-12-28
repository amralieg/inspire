REQ-409 DUPLICATE scratch/c98_q409g6 e32c4d162 superseded by REQ-418 (D-SL-10B, D-SL-11): commit 759a0c82d on origin/dev removed run-as-me; Inspire reads, checks and launches as the App service principal, so a non-installer can start Discover/Build and the Genie Code check uses the run identity. The REQ-409 fixes (851e33d41, 9d39d52aa, 1dcb3f51c, 76e5f923f) patched run-as-me and were deleted with it. Same conclusion as earlier builders q409 (849c715) and q409n (ae63767c3).
Closing grep on origin/dev e32c4d162 (whole tree minus node_modules, test, docs, reports): INSPIRE_RUN_AS_PERSON|runAsRuns|run_as = bool|runAsUnchecked -> 0 hits.
Replacement coverage on dev: backend/test/spIdentity.test.js and installer ServicePrincipalOnlyTest (added in 759a0c82d).
Serverless test run: NOT done here; the only submit tool in the repo (submit_walk.py) runs App walks, not unit tests, and the mode REQ-409 describes no longer exists. The identity behaviour is proved by the REQ-418 live walk (REQ-418 still BUILDING on the ledger).
Live walk: NOT-WALKABLE. No App, job, alert, dashboard or Genie space created (D-33: nothing to delete).
Ledger note for the coordinator: close REQ-409 as superseded by REQ-418; I did not edit the ledger.
DONE 845405a68
