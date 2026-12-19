# yreq0844 result (REQ-0844)
REQ-0844 FIXED origin/dev 01670758d already satisfies the row: code commit 98d95cac5 (answeredWithinOrCancel in app/backend/server.js aborts the executeSql signal at the picker budget, so a SHOW SCHEMAS or SHOW CATALOGS still running is cancelled on the warehouse), an ancestor of origin/dev (merge fb6fad74e). Fail-first test on dev: launchStalled.test.js "expanding a schema on a cold warehouse answers within one budget and cancels the SHOW SCHEMAS it stopped waiting for", re-run here on this checkout: passing.
REQ-0844 NOT-WALKABLE a real cold-warehouse statement outlasting the budget cannot be forced on demand; c104w53r1 live walk (my-gcp, run 702547632438977, build rc.9) confirmed no SHOW SCHEMAS left RUNNING, 0 console errors, 0 4xx/5xx at both viewports. The passing test that observes the cancel POST is the proof.
Lines this run (src, tests): +0/-0, +0/-0. No App, job or alert created; nothing to delete (D-33).
Not worked on: a new live walk (no change to code; prior walk stands); node suites on GitHub CI for this branch (result-only commit).
DONE 01670758d
