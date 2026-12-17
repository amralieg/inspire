# fix616x: "Value across all runs" panel closes by X, Escape and outside click (REQ-616, C98-616-CLOSE)

Closing grep: AllRunsValuePanel is rendered at ChoosePage.jsx (Start, fixed, passes onClose) and ResultsPage.jsx:1568 (no onClose, so no X there; Escape and outside click were not added there: non-goal, it is a different page and not the reported panel).
Lines: src +27 -3 (ValueTotalsPanel.jsx, ChoosePage.jsx), tests +34 -0 (c32AllRunsValueOnce.ui.test.mjs), walk +40 (walk616m.mjs, new: it did not exist on dev).

REQ-616/close-x UI-TEST PASS 8e3a0081c5 c32AllRunsValueOnce.ui.test.mjs new case: opens panel, clicks X, aria-expanded=false; fails on dev (1 fail), passes on branch (3/3)
REQ-616/close-escape UI-TEST PASS 8e3a0081c5 same case: Escape closes it, focus returns to the toggle
REQ-616/close-outside UI-TEST PASS 8e3a0081c5 same case: click at (5,5) closes it
REQ-616/keep-inside UI-TEST PASS 8e3a0081c5 same case: click on the panel heading keeps it open
REQ-616/gates PASS noCompanyNames 11/11; notebook cmp identical and bundle leaves no diff; npm run build ok
REQ-616/walk616m-harness PASS walk616m.mjs reopens the panel before every close row and asserts aria-expanded=true at row start (fixes the close-outside harness FAIL); node --check ok, not yet run live
REQ-616/live-walk-1440x900 BLOCKED no scratch App on an installed build of this branch: the installer path (pre-release build, manifest, workspace installer, App start) did not fit the 1800s budget after npm/clone rate limits; no App or job created, so nothing to clean up (D-33)
REQ-616/live-walk-1280x800 BLOCKED same reason

Next step for whoever installs the branch on a my-gcp scratch App: python app/scripts/live_walk/submit_walk.py --profile my-gcp --app <App URL> --base /Workspace/<folder> walk616m.mjs walk616m -- --viewport desktop (and the 1280x800 viewport key from walklib VIEWPORTS), then D-33 cleanup.

BLOCKED live walk needs an installed scratch App of scratch/c98_fix616x
