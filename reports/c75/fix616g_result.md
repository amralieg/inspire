# fix616g result (REQ-616)
SETUP-01 PASS App inspire-w616-c74 (my-gcp) reinstalled through the workspace installer from scratch/c81_fix616g build 85877fcb8 (v1.6.2), installer run 344838219642452 SUCCESS (first run 699445011048877 FAILED: stale zip in the install folder, fixed by replacing it); no job of the App's service principal was running. Served assets index-Clw2JPxX.js and index-DW2VG1eW.css equal the local dist (assetsMatchBuild true in all 4 walks).
FAILFIRST-01 PASS efa575dc3 walk openers, select class, shown-refusal rule: fails with ERR_MODULE_NOT_FOUND before walk616_openers.mjs exists, 10/10 pass after (cac453411).
FAILFIRST-02 PASS 3d254df93 run card info icon clickable (gr1StatBox, 5 pass 1 fail before, 6 pass after 85877fcb8).
FAILFIRST-03 PASS 02acb8d9a selected tab is an idempotent no-op (9 pass 1 fail before, 10 pass after 1305b19f3).
WALK-ROUTES-1440x900 PASS 19 PASS 0 FAIL 0 BLOCKED, run 245897833766286 (rerun after the aria-selected class; first desktop run 428748537401271 had 18 PASS 1 NOOP-DEFECT on the selected Active tab).
WALK-ROUTES-1280x800 PASS 19 PASS 0 FAIL 0 BLOCKED, run 785410092375020.
WALK-PANELS-1440x900 PASS 7 PASS 0 FAIL 0 BLOCKED, run 923628873503172 (ABOUT-Heading was UNCLICKABLE on the old build, PASS now).
WALK-PANELS-1280x800 PASS 7 PASS 0 FAIL 0 BLOCKED, run 572352495204878.
BLOCKED-FAULTS PASS 0 of the 15 BLOCKED rows remain: openers now pick the first use case card, the first Open of the Runs list, the column picker (opens each use case in turn), the first clickable info icon and the No run open text; a fresh page loads per row.
FINDING-403 PASS not a frontend defect. The 403 on GET /api/run/<id> in fix616f was the previous row (RUNS-Open) opening a run the walk identity cannot read; the response landed in the next row because a hash-only goto keeps the SPA mounted. Monitor already handles 403 and shows "Cannot read this run". Walk now loads a fresh page per row and a 403 on GET /api/run/<id> counts as shown refusal only when the page says so (isShownRefusal). On this run the opened run was readable (no 403). Backend half stays with fixrun403f; no run-route backend file touched.
PRODUCT-01 PASS run card About this value icon sat under a pointer-events-none wrapper (card button took the click, no hover text); ChoosePage.jsx data-run-aside now passes data-value-info through. Closing grep: the only other pointer-events-none wrapper around ValueInfo (ResultsPage) already has it.
CI-01 BLOCKED no CI run by this builder (coordinator runs full CI); local: noCompanyNames 9/9, notebook cmp equal, bundle no diff, frontend npm run build ok, walk616_classes 10/10, gr1StatBox 6/6.
CLEANUP kept: App inspire-w616-c74, workspace folders inspire_install_f616f and walks_c81 (reruns need them). Created and deleted: none (no new App, job, alert, dashboard, Genie space). Replaced one stale inspire-app.zip and removed one stale extracted inspire-app folder in inspire_install_f616f.
NOT covered: dark theme, phone, keyboard-only; the 4 walks click each control once on a fresh page.
Lines: src +1 -1 (ChoosePage), walks/tests about +130 -30.
DONE 4bb0ac8c0
