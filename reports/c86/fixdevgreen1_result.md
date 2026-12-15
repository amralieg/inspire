# fixdevgreen1 result (C90)

Finding: dev baseline CI run 1058177750927259 tested dev 5f380d04e (14 Dec 14:42Z), 107 commits behind c048bab06. Its leak red (carried reports/ with run ids) and the W1a-07 launch-wait red were already fixed on dev by c7841cd1b / ed5020592 and d8241c422, so those need no change. Every fix below is test-only; no assertion, threshold or expected value changed (the 3000 ms bar, the 100 ms spinner bar and the 1 s bar are untouched).

Baseline's 11 failed tasks (no attempt succeeded), first failure, and what was done:
- checks_1of1 FIXED-ON-DEV: leak scan, 31 new run-id numbers from reports/ on dev (removed by c7841cd1b).
- backend_4of4 FIXED: req593a_identity "the list names only routes that use the SP token": POST /api/run/check stale in SP_ALLOWED (handler delegates to runCheckAnswer, no token helper named); entry removed. Passes locally 5/5.
- backend_2of4 FIXED-ON-DEV: c32Stab2 W1a-07 launch answered 202 "starting" (d8241c422).
- backend_1of4, backend_3of4 LEFT: cc3SameAssetBuilds, launchModelAccess, modelSelfCheck, runAgain, routeOutputWrites, inspireSetup all PASS locally on dev tip (git sha c048bab06 + frontend deps); in CI they fail with "launch answered 202 starting / job not created" after 8 s. Cause not reproducible off CI: needs the CI log of a tip run.
- shell_3of12 FIXED: busy.test.mjs bulk action spinner 139 ms vs 100 ms bar: the timed click ran while the list was still redrawing; added `await idle(page)` (as the drawer test already does) in the bulk and own-statuses tests.
- frontend_35of64 FIXED: w55Concurrency double Build answered [200,200]: Playwright clicks the two tabs one after the other, the second landed after the first build finished; both clicks are now dispatched in the page at once after both buttons are visible.
- frontend_43of64 FIXED: navHistory deep link test hit the 120 s test timeout (5 loads in one test); one test per address.
- frontend_56of64 FIXED: c65wk1 REQ-003 read the row and body boxes before the resize relayout settled; scroll and read now wait for two equal layout reads.
- frontend_57of64 FIXED: fx94 "Loading your builds within 1 s" timed the lazy chunk fetch of the later-page prefetch; the test waits for network idle before setting #/build.
- frontend_58of64 FIXED: r593DataWire REQ-649 captured the step tree while the step was still redrawing (stale sections); capture waits for two equal reads.

Later branch CIs (fixmerge10 run 797148777909229, my-gcp): frontend_24of64 and frontend_22of64 reds (demo bar "no native select", REQ-1234 reload) are tests that exist only on those branches (not on dev), left; frontend_56of64 amber/Monitor count red is the qualityBar race, FIXED (the Monitor shows "Counting use cases..." until figures arrive; qualityBar tests now wait for the count line, same as monitorQualityBarCount); backend_2of4 REQ-406 table-unreadable and funit/shell_11of12/frontend_55 of other branches: LEFT, no logs read (their run ids were not given).

Local proof: 16 UI files and 6 backend/shell files run locally (max 3 per run): all pass after the change. Full proof needs the coordinator's serverless CI on fix/c90_devgreen1 (tip 919e938ae + the REQ-649 commit).
No jobs, Apps or run artifacts were created (D-33: nothing to delete).

Fix branch fix/c90_devgreen1 tip a67245a22.
DONE a67245a22
