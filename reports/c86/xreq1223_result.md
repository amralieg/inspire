# xreq1223 result (REQ-1223, branch scratch/c98_xreq1223 from origin/dev 65749d6aa)
Step 1: the row's fix c5f8fcc29 (REQ-C65-005) is an ancestor of dev (earlier attempts q1223, q1223g7, h1223 agree). But req65005MonitorReview.ui.test.mjs was FLAKY on current dev: 4 of ~9 runs failed under parallel load ("smallTargets" at 1280x800 and once 1440x900, quiet runs pass).
Root cause: the Review row "Rename this use case" button (EDIT_BTN, 14 px line + 2x5 px padding) measured 23.99994 px tall, under the probe's 24 px bar by sub-pixel rounding. Caught with a raw-rect dump under 6 parallel runs (2 hits, same button). The bar stays at 24.
Fix (1 site, shared by every EDIT_BTN use; closing grep: grep -rn EDIT_BTN src = definition + 2 uses, all through the constant): min-h-6 added to EDIT_BTN in app/frontend/src/components/UseCaseNameEditor.jsx.
Test: new 4th test in the existing app/frontend/test/ui/req65005MonitorReview.ui.test.mjs (no assertion edited): EDIT_BTN carries min-h-6. Before fix: pass 3 / fail 1; after: pass 4 / fail 0.
Pre-push: noCompanyNames 11/11 pass; notebook cmp ok; bundle script leaves no diff; npm run build see commit note.
Lines: src +1 -1, tests +9 -0.
Live walk: NOT-WALKABLE now (no Monitor/Review probe walk on dev; Review rows need a finished Discover session); the test on the branch is the proof. No node suites submitted serverless (hold D-G13-14); GitHub CI run for this branch not yet cited.
D-33: nothing created (no App, job, alert, dashboard, Genie space). Skipped: none. Not worked: live walk at 1440x900 and 1280x800; other REQ-608 rows.

REQ-1223 FIXED scratch/c98_xreq1223 (sha in DONE line) c5f8fcc29 base fix plus min-h-6 on the Edit button removes the 23.99994 px flake; test 3/1 before, 4/0 after
DONE 8dbb4aaf4
