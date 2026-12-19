# yreq607 (REQ-607, Low feature: a button on the MVP build page to follow the Databricks job that creates the MVP)

Step 1: origin/dev already satisfies the row. Landed in 2fd396591 (one "Follow the job in Databricks" button on the MVP build card, running or ended), 7b9ab3f55 and 773410bcf (status carries build_run_url), 39b17ae3a (open build page asks status for its run link). Button: app/frontend/src/components/MvpProgress.jsx (data-build-job-link); backend: implementRoutes.js build_run_url. No code change on this branch (0 lines added or removed, src and tests).
Tests on origin/dev (1b5feaf54), run locally after npm ci: backend/test/implementRoutes.test.js REQ-607 1/1 pass; frontend/test/ui/implement.ui.test.mjs "REQ-607: a finished build and a failed build still link to their job run, so the logs can be traced" 1/1 pass.
Step 3 live walk: FAIL for environment reasons, not product. Run 259014798195738 (my-gcp, laptop 1280x800, App inspire-c98-q607) SUCCESS as a job but B01 B04 B05 B06 FAIL: every session-scoped /api/inspire call returned 403 "could not check that you can read every table of this scope" because session 1797659837995937237 no longer exists in the installer table (0 rows; the 4 existing sessions have empty scopes), so the fail-closed scope check refuses and the build page is never reached. Granting the App SP SELECT in round 6 did not change this. A fresh discovery plus MVP build on a new session would be needed (about 26+ min build).
Not repeated: no new walk submitted; six earlier rounds (q607r1..r6) were spent on walker and scratch-install gaps.
D-33 cleanup: deleted App inspire-c98-q607 (state DELETING), walk folders q607r1..r7, workspace folder /Users/amr.ali@databricks.com/c98q607 (verified gone or deleting).
Skipped (destructive, listed for Amr): the installer schema c98_wk8_inst (scratch catalog, own install; DROP not run).

REQ-607 PASS-BY-TEST 1b5feaf54 the feature is on dev with passing tests; live walk NOT-WALKABLE on the current scratch install (session missing, scope check fails closed)
DONE 1b5feaf54
