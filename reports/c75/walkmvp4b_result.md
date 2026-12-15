# walkmvp4 result (builder c80)
Build under walk: dev 216e52f09 as v1.6.2-rc.1 (App header shows it; served assets index-CJWa6a3o.js, index-DW2VG1eW.css). App inspire-c79-walkmvp4 on my-adp: https://inspire-c79-walkmvp4-7405617889454112.12.azure.databricksapps.com (installed by the workspace installer, run 908204536967135, by the previous builder). Neutral source: vibe_dryrun_smoke_v2.c79_src (sales_customers, sales_franchises, sales_transactions).
Why the earlier Discover walk (run 824444216318620) failed: the walk identity (inspire_test_nonadmin) held no grant on the 3 tables ("You can read 0 of 3 tables", /api/run/check 403). Fixed: GRANT USE SCHEMA, SELECT, READ METADATA on the schema to the walk SP and the App SP; SHOW GRANTS lists them.
Discover walk (journey.mjs --phase start) run 843075516232227 on my-adp: J01-J02, W01-W08, M01 PASS; Discover launched: session 1797298071548274928, Discover job run 548547580283376 (RUNNING at 01:31Z). Results folder <walks>/mvp4start2_20261215T012601Z.
ISSUE (proposed Medium, evidence): W09_launch right after launch: GET /api/inspire/run-figures 500 and GET /api/inspire/value/answers 500 (walk run 843075516232227, desktop). Cause not yet shown.
No MVP exists on the App yet; the vibe edits need a built MVP (build 1) and then a second build with vibes (build 2).
REQ-045 BLOCKED not walked yet: needs a built MVP (build 1 not started; Discover run 548547580283376 still running)
REQ-047 BLOCKED not walked yet: same
REQ-046 BLOCKED not walked yet: same
WAITING 548547580283376 when the Discover job ends: Review (session 1797298071548274928) > Build MVP on one use case (wizard Recommended, App with Genie, Create a new App, Build), wait for its job and record its run id, then vibe rebuilds: "add a column", "remove the <page> page", and an unmet ask, each walked at 1440x900 and 1280x800.
--- walkmvp4b progress (builder c80, my-adp, App inspire-c79-walkmvp4, build v1.6.2-rc.1) ---
SETUP FIX: the Build MVP wizard blocked ("App cannot be built: Needs access go/inspire does not have on the SQL warehouse") until the App service principal held CAN_MANAGE on the starter warehouse; granted it (shown by get-permissions; no grant refused).
BUILD 1 (Merge Duplicate Customer Records, session 1797298071548274928): Build MVP wizard walked Standard path 1 How to build, 2 What (App with Genie), 3 Look (Create a new App, one App per domain), 4 Build; no console errors, no 4xx/5xx; clicked "All Good, Build it Now" in walk run 411499835645487 at 09:56Z; MVP job run 654898101904055 (go/inspire - MVP - AI001UC001 ... v1) RUNNING.
RUNFIG: C80-RUNFIG-500 not yet re-checked after this launch (previous record: walk run 843075516232227 saw 500 on run-figures and value/answers).
REQ-045 BLOCKED needs MVP v1 built (job run 654898101904055 running); then vibe rebuild "add a column"
REQ-046 BLOCKED same; unmet ask rebuild
REQ-047 BLOCKED same; "remove the <page> page" rebuild
NOT WORKED ON: the 3 vibe rebuilds and the 3 row walks at both viewports.
WAITING 654898101904055 when it ends SUCCESS: run buildmvp_probe.mjs (app/scripts/live_walk) with --btn for the built row's rebuild button, --vibe "<ask>" --build 1 for each of 3 asks (add a column; remove the <page> page; an unmet ask), then walk the 3 rows at 1440x900 and 1280x800 (blocked by C80-MVPAPP-500 if the App answers 500)
