# c104w05 result (REQ-317, REQ-320, REQ-321, REQ-330, REQ-331)

Build: dry-run release v1.6.2-rc.8 of origin/dev c0272a693, installed once on scratch App inspire-c98-c104w05 (profile my-adp), installer run 782474451481803 SUCCESS.
App URL: https://inspire-c98-c104w05-7405617889454112.12.azure.databricksapps.com  App SP: 5c195456-9e05-43da-ae1d-118a4665cc4b
Served asset hash: assets/index-BWby2VSo.js, assets/index-BHxzpTyg.css
Fixture: amrali_semunity.c79_walkfix (customers, orders, products); App SP granted USE CATALOG, USE SCHEMA, SELECT, READ METADATA.

SETUP-SKIP PASS wizard skipped: /api/defaults envSkipsSetupWizard=true, no Setup Wizard text; 1440x900 and 1280x800; 0 console errors, 0 page errors, 0 4xx/5xx; walk run 747825887587270 (my-adp); shots SETUP-SKIP_desktop.png, SETUP-SKIP_laptop.png
REQ-320 PENDING journey walk run 882617080738760 (journey.mjs --phase start) submitted; Discover -> use case -> build Agentic App -> open -> agent answers still to walk
REQ-330 PENDING needs a built App answering a Genie question (headers match columns, one table, no "Asked Genie:" text); after the journey run
REQ-331 PENDING needs a build with a chosen Grouping surviving a repair; after the journey run
REQ-317 PENDING no UI surface (Python suite); serverless run of the suites not started yet
REQ-321 PENDING no UI surface (4 suites incl. repo-root layout); serverless run not started yet

Created for D-33 cleanup (not yet deleted, the continuation still needs them): App inspire-c98-c104w05; workspace folder /Users/<me>/c98c104w05; walk jobs/runs 747825887587270, 882617080738760; installer run 782474451481803.


c104w05r1 progress: session from walk 882617080738760 = 1797622526731388136 (Discover run 301228279338954, launched 19:35Z). First review submit failed on my typo in the App URL (run 1099451665485823, ERR_NAME_NOT_RESOLVED), resubmitted with the right URL.
Review walks (journey.mjs --phase review --wait): desktop 1440x900 run 363906290579389, laptop 1280x800 run 91099457338863 (both my-adp, still RUNNING at 1300s; results folders /Workspace/Users/<me>/c98c104w05/walks/c104w05r1_20261218T194347Z and c104w05r1l_20261218T194439Z).
Suites (REQ-317 python app/agent/tests, REQ-321 backend node suite) run 934836288043042 FAILED in my runner (venv missing, shared /tmp dir); fixed runner it/suite_job.py (not in repo), resubmitted as run 1049481083222953 (my-adp), logs /Workspace/Users/<me>/c98c104w05/suites/out_python and out_backend. Frontend and app_shell suites not planned in this slot.
Open work: no journey walk exists for REQ-330 (Genie answer in the built App) or REQ-331 (grouping survives repair); after review, run mvp.mjs to build an Agentic App, then write and run a short Ask walk (new file under app/scripts/live_walk only).
Created for D-33 (still needed): App inspire-c98-c104w05; folder /Users/<me>/c98c104w05 (incl. suites/); walk runs 747825887587270, 882617080738760, 1099451665485823, 363906290579389, 91099457338863; suite runs 934836288043042, 1049481083222953; installer run 782474451481803.


c104w05r2 progress: runs 363906290579389, 91099457338863, 1049481083222953 all failed, none by product defect.
Walks 363906290579389 / 91099457338863 (journey.mjs --phase review --wait): the Discover run 301228279338954 had already ended SUCCESS, but the walker held one WALK_TOKEN bearer for a 90 min Monitor poll ("job=?" every beat); the final page was the workspace login redirect and the row M02_monitor_done FAILED on the token, not on the App. Infrastructure/walker: resubmitted once without --wait, fresh token: desktop run 577532542611624, laptop run 227910893546847 (my-adp).
Suites run 1049481083222953: python task rc=4 because my runner (it/suite_job.py, not in repo) passed the dependency list as ONE quoted argument (pip: Invalid requirement) so pytest plugins were missing; backend node suite hit its 3000 s limit with ~30 tests hung at 90 s each and no summary printed. Runner fixed (deps unquoted, --test-timeout=30000 --test-concurrency=4, 2300 s cap), resubmitted as run 347193050418219 (my-adp), logs suites/out_python2 and suites/out_backend2.
Created for D-33 (still needed): App inspire-c98-c104w05; folder /Users/<me>/c98c104w05 (incl. suites/, walks/); walk runs 747825887587270, 882617080738760, 1099451665485823, 363906290579389, 91099457338863, 577532542611624, 227910893546847; suite runs 934836288043042, 1049481083222953, 347193050418219; installer run 782474451481803.


c104w05r3 progress: walk runs 577532542611624 (desktop) and 227910893546847 (laptop) SUCCESS on my-adp.
REQ-320 R01_list PASS desktop 1440x900 + laptop 1280x800: use case list opens, 0 console errors, 0 4xx/5xx, App inspire-c98-c104w05, run 577532542611624 / 227910893546847, shots R01_list_*_light.png
REQ-320 R02_detail PASS desktop + laptop: click use case 'Merge Duplicate Customer Records' opens detail, 0 console errors, 0 4xx/5xx, same runs
REQ-320 R03_value PASS desktop + laptop: Calculate value, accept and save; value calls scope/preview/answers PUT/totals all 200, 0 console errors, same runs
Suites run 347193050418219 FAILED (INTERNAL_ERROR): python task hit the 3000 s timeout, backend node task hit the 2300 s timeout, both with no summary; infrastructure (hung runner), not a product failure. Diagnosing from logs, then targeted rerun on another profile.

c104w05r3 diagnosis: suites run 347193050418219 (REQ-317 python, REQ-321 backend): python task ~4900 tests passed with 0 F in the log, then hung until the 3000 s cap (no summary printed); backend task 253 pass / 280 fail with 30 s timeouts in REQ-793 and C65-CLS5K2 run-check tests and 'workspace did not answer (fetch failed)' retries, cut off at 2300 s. Infrastructure/runner (no per-test cap, concurrency 4), not a proven product defect; REQ-317/321 stay unproven until a run prints a summary.
Resubmitted once on my-gcp: run 374409349699936, python with --timeout=120 --durations=15, backend with --test-concurrency=16, both capped at 1500 s per task and logging TIMEOUT; logs at /Workspace/Users/<me>/c98c104w05r3/suites/out_python3 and out_backend3. (My first submit 911287129360856 carried a script typo of mine; cancelled.)
MVP build walk submitted: mvp.mjs --session 1797622526731388136 --vp desktop --wait-min 4, run 755050226222236 on my-adp, results folder /Workspace/Users/<me>/c98c104w05/walks/c104w05r3mvp_20261219T005940Z. REQ-330/331 need an Ask walk on the built Agentic App after it (no Ask walk exists in app/scripts/live_walk; write a new file there only).
Created for D-33 (still needed): App inspire-c98-c104w05; folder /Users/<me>/c98c104w05 (incl. suites/, walks/) on my-adp; folder /Users/<me>/c98c104w05r3 on my-gcp; walk runs 747825887587270, 882617080738760, 1099451665485823, 363906290579389, 91099457338863, 577532542611624, 227910893546847, 755050226222236; suite runs 934836288043042, 1049481083222953, 347193050418219, 911287129360856, 374409349699936; installer run 782474451481803; any MVP Agentic App and job the build creates.

c104w05r4 progress (continuing r3):
REQ-317 PENDING no UI surface. Serverless python suite runs: r3 run 374409349699936 (my-gcp) printed 15793 dots, 66 F, 90 s then hit the 1500 s cap (rc=124), no summary; numpy ABI notice `_ARRAY_API not found` in the log. Resubmitted once on my-adp with -v --tb=line --timeout=60: run 1074960933887622 (log suites/out_python4 under c98c104w05r4).
REQ-321 PARTIAL no UI surface. Targeted backend run 476059518222474 (my-adp, 11 files): 82 pass, 20 fail. 16 appReads.test.js failures are ECONNREFUSED 127.0.0.1 (test server not reachable in the job, infrastructure); 4 repoRoot.test.js failures come from my runner (tarball has no .git, LICENSE, README). repoRoot.test.js on origin/dev fb6fad74e run locally: 4 of 4 pass. The reports/ folder on this scratch branch is by design (the result file) and never lands on dev.
MVP build: walk 755050226222236 B01-B03 PASS desktop; B04 FAIL (walker wait-min 4 too short, cell "Building..."); re-read run 287217698760098: row now "Rebuild MVP", so the build FAILED. Job 946456202892676 "MVP - AI043UC001 Merge Duplicate Customer Records - v1" INTERNAL_ERROR: "RuntimeError: The use case MVP failed for AI043UC001; the Build page shows each step and error" (inspire_lib.py:62083, all outcomes failed). Step error text is on the Build page; reading it with diag run 883990534976155.
Created for D-33 (still needed): App inspire-c98-c104w05; folders /Users/<me>/c98c104w05 and /Users/<me>/c98c104w05r4 on my-adp; runs 287217698760098, 1074960933887622, 476059518222474, 883990534976155; MVP job 946456202892676 and any MVP App.
