# walkmvp4 result (builder c80)
Build under walk: dev 216e52f09 as v1.6.2-rc.1 (App header shows it; served assets index-CJWa6a3o.js, index-DW2VG1eW.css). App inspire-c79-walkmvp4 on my-adp: https://inspire-c79-walkmvp4-7405617889454112.12.azure.databricksapps.com (installed by the workspace installer, run 908204536967135, by the previous builder). Neutral source: vibe_dryrun_smoke_v2.c79_src (sales_customers, sales_franchises, sales_transactions).
Why the earlier Discover walk (run 824444216318620) failed: the walk identity (inspire_test_nonadmin) held no grant on the 3 tables ("You can read 0 of 3 tables", /api/run/check 403). Fixed: GRANT USE SCHEMA, SELECT, READ METADATA on the schema to the walk SP and the App SP; SHOW GRANTS lists them.
Discover walk (journey.mjs --phase start) run 843075516232227 on my-adp: J01-J02, W01-W08, M01 PASS; Discover launched: session 1797298071548274928, Discover job run 548547580283376 (RUNNING at 01:31Z). Results folder <walks>/mvp4start2_20261215T012601Z.
ISSUE (proposed Medium, evidence): W09_launch right after launch: GET /api/inspire/run-figures 500 and GET /api/inspire/value/answers 500 (walk run 843075516232227, desktop). Cause not yet shown.
No MVP exists on the App yet; the vibe edits need a built MVP (build 1) and then a second build with vibes (build 2).
REQ-045 BLOCKED not walked yet: needs a built MVP (build 1 not started; Discover run 548547580283376 still running)
REQ-047 BLOCKED not walked yet: same
REQ-046 BLOCKED not walked yet: same
--- walkmvp4b progress (builder c80, my-adp, App inspire-c79-walkmvp4, build v1.6.2-rc.1) ---
SETUP FIX: the Build MVP wizard blocked ("App cannot be built: Needs access go/inspire does not have on the SQL warehouse") until the App service principal held CAN_MANAGE on the starter warehouse; granted it (shown by get-permissions; no grant refused).
BUILD 1 (Merge Duplicate Customer Records, session 1797298071548274928): Build MVP wizard walked Standard path 1 How to build, 2 What (App with Genie), 3 Look (Create a new App, one App per domain), 4 Build; no console errors, no 4xx/5xx; clicked "All Good, Build it Now" in walk run 411499835645487 at 09:56Z; MVP job run 654898101904055 (go/inspire - MVP - AI001UC001 ... v1) RUNNING.
RUNFIG: C80-RUNFIG-500 not yet re-checked after this launch (previous record: walk run 843075516232227 saw 500 on run-figures and value/answers).
REQ-045 BLOCKED needs MVP v1 built (job run 654898101904055 running); then vibe rebuild "add a column"
REQ-046 BLOCKED same; unmet ask rebuild
REQ-047 BLOCKED same; "remove the <page> page" rebuild
NOT WORKED ON: the 3 vibe rebuilds and the 3 row walks at both viewports.
--- walkmvp4c (builder c81, my-adp, App inspire-c79-walkmvp4, build v1.6.2-rc.1) ---
FAILURE CLASS of run 654898101904055 (the MVP build job, not a walk; INTERNAL_ERROR/FAILED): environment race, not a walk-script fault. Quoted: "RuntimeError: The use case MVP failed for AI001UC001; the Build page shows each step and error." Step error in __inspire_implement: "App not published: the App inspire-live-walk-customer exists but is not this use case's App, so go/inspire neither deploys to it nor grants it access to a table". Another session's walk created an App with that same name (SP other than ours, 10:40Z) while build 1 ran. Weak point (evidence only, no product change): name uniqueness is checked at wizard preflight, not at deploy.
FIX: rebuild via Review > "Rebuild MVP"; the wizard now auto-named the App inspire-live-walk-customer-2 (screenshot shots/buildbtn4.png in walk run 189535201668090: "'inspire-live-walk-customer' is used by another App in this workspace, so go/inspire named this App 'inspire-live-walk-customer-2'").
WALK SCRIPT FAULTS fixed in app/scripts/live_walk/buildmvp_probe.mjs (walk runs 53852502472745 button is "Rebuild MVP" not "Build MVP"; 855891218393505/728378517043918/510950144210860 stepped Next instead of Build): final step is now found by the "Build it Now" button, Next by exact name.
BUILD 1 (v2) clicked "All Good, Build it Now" in walk run 189535201668090 at 11:33Z: MVP job run 318732038447758 RUNNING (go/inspire - MVP - AI001UC001 ... v2).
RUNFIG: C80-RUNFIG-500 not re-checked in this session (no launch walked); previous evidence stays: walk run 843075516232227 saw 500 on run-figures and value/answers.
REQ-045 BLOCKED needs MVP built (run 318732038447758 running); then vibe rebuild "add a column"
REQ-046 BLOCKED same; unmet ask rebuild
REQ-047 BLOCKED same; "remove the <page> page" rebuild
NOT WORKED ON: the 3 vibe rebuilds and the 3 row walks at both viewports; cleanup (D-33) not done: App inspire-c79-walkmvp4 and generated App inspire-live-walk-customer-2 kept. My IAM grant: SELECT on the scratch inspire schema to my own user (read step errors).
WAITING 318732038447758 when it ends SUCCESS: python3 submit_walk.py (my-adp, base /Workspace/Users/amr.ali@databricks.com/walks) buildmvp_probe.mjs NAME -- --session 1797298071548274928 --build 1 --btn '^Rebuild MVP' --vibe "<ask>" for each of 3 asks (add a column; remove the <page> page; an unmet ask), then walk the 3 rows at 1440x900 and 1280x800 (C80-MVPAPP-500 if GET /api/app answers 500)
