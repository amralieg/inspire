# ft42 result (base origin/dev ba73e79b)

All five rows are ON-DEV: the code is merged into dev and its tests pass on a dev checkout. The ledger rows still read OPEN or LOCAL, which is stale. No code change was needed, so no fail-first test was added. No live walk was done (a later walk builder does that).

REQ-541 ON-DEV 4b2b4e17 (W-3, 14 viz blocks and 10 motions; gate fix c4633e94 moved motion.js into viz/). Test: app_shell/web test/viz.test.mjs + vizContract.test.mjs, 19/19 pass.
REQ-542 ON-DEV 4fa09c96 (One-by-One wizard f7aaf17c; public_page focus_spec hotfix e4c7fb70). Test: test/focus.test.mjs + focusJourney.test.mjs, 13/13 pass.
REQ-543 ON-DEV 511a13cb (Make it yours + tour; 5-stop cap ecf4a166 and 86affa2b; rc.7 gate fixes 9c217ded). Test: test/tour.test.mjs + onboarding.test.mjs, 28/28 pass.
REQ-544 ON-DEV c7cf8536 (five-step value dialog, three-digit money; ledger REQ-550 records the audit at 5385189f0). Test: frontend/test/ui/req544ValueFiveSteps.test.mjs, 2/2 pass (R544 five steps; K04-03 long kind name).
REQ-545 ON-DEV 74e51c80 (HEADER_ACTIONS one left-aligned row under the name, More last, score inline, no value box; More menu on the page layer). Test: frontend/test/ui/req545HeaderActions.ui.test.mjs, 4/4 pass at 1440x900 and 1280x800.

Note: the ledger row for REQ-545 still says T-UX-19 "no score box"; the REQ-752-c27 row records that Amr's answer was "Score box". The test follows Amr's answer (score box, no value box). The ledger text is the stale part.
Created assets: none (no App, job, alert, dashboard or Genie space).
Skipped: nothing. Not run: the full CI (the coordinator runs it on serverless).

DONE a1b653b8
