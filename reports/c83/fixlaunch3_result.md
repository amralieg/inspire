# fixlaunch3 (REQ-1245)
ROOT CAUSE: scratch/c83_fixlaunch2 cut LAUNCH_ANSWER_MS 8000 -> 2500 for EVERY start route (launchBoard.answered, /api/run, follow). So (1) POST /api/run answered 202 at 2.5 s, before its own 3 s profile-link wait could return the run id + warning (B-05); (2) implement/submit (double Build, 600 ms/query harness) answered 202 instead of 200 (w55 test); (3) qualityBar Monitor shows "Counting use cases..." (a start route answered 202 / slow launch; re-verified by 3 CI runs below).
FIX: launchBoard.js: per-route bound (answerFor); answerMs(env, fallback); new LAUNCH_LONG_ANSWER_MS=8000 default for LB.answered routes; answeredRoute default stays 2500. runPlans.js: runplans launch + start pass answerFor 2500. NOTE scope: one line in server.js (/api/run waits LB.answerMs(process.env, LONG)) was needed for B-05; no other file outside the brief's two. Decided C67 tests untouched (default bound still <3000).
TEST: launchLedger.test.js + 1 test (fails before: 2 reds with fix stashed incl. B-05; passes after). Local: launchLedger+c24BLaunch+c32Stab2 = pass 33 fail 0.
OUT OF SCOPE reds seen in run 555893424017743 (not mine): req593a_identity "list names only routes that use the SP token" (POST /api/run/check), repo-root tree tests (reports/ folder on the branch).
NOT DONE: serverless CI proof pending.
R-backend_1of4 WAITING 937624867932126 commit d18e5a6e0
R-w55 WAITING 937624867932126 ui_w55
R-qualityBar WAITING 937624867932126 ui_quality, ui_quality_b, ui_quality_c (3 runs, flake check)
Results: /Workspace/Users/amr.ali@databricks.com/inspire_ci/c83f3/results/d18e5a6e0d (my-gcp)
WAITING 937624867932126 read results dir above: backend_1of4.log, uifile*.log (ui_quality_b/_c subfolders); expect 0 red among the 3 named tests.
