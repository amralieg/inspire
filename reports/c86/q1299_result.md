# q1299 REQ-1299 (High): run/check 403 lacks permissions list (ISS-C85-02)

REQ-1299 DUPLICATE of REQ-1285 (same finding ISS-C85-02; REQ-1208 also lists REQ-1410/1283/1285). Already satisfied on origin/dev 92c9a45ed by 5195b9377 (wizard raises the 403 grants so Permission Required opens) and 389370b46 (dialog keeps grants readable). Backend 403 already carries permissions (app/backend/lib/ucReads.js unreadableRefusal -> readPermissions). No code change on this branch.
DEV-PROVEN-LOCAL (not serverless): app/frontend/test/ui/req825RunCheck403.ui.test.mjs, test "ISS-C85-02 REQ-406: a 403 run check with grants opens the Permission Required dialog": origin/dev 92c9a45ed pass 2/0; with StartWizard.jsx from 5195b9377^ it FAILS (pass 1, fail 1); StartWizard.jsx restored afterwards (git status clean). Run on inspire-w13 with node --test, not on a serverless profile.
Live walk: NOT-WALKABLE: the 403 needs a non-admin person without grants on the run's tables; the my-* profiles sign in as workspace admin, so the screen cannot be reached. The passing UI test is the proof. No App, job, alert, dashboard or Genie space created (D-33: nothing to delete).
Not done: serverless run of the test (no suite runner for it in this kit; coordinator runs full CI on serverless).
DONE c5c602b0a
