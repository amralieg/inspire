# p1481r11 (REQ-1481..1485) live proof, builder state

Base: origin/dev febd13410 (contains the merge train mtr148). Branch scratch/c98_p1481. No code changed.

Step 1 build: dry-run release v1.6.2-rc.9 built from febd13410 (leak scan 0 hits). Install NOT started: the install guard refuses.
Guard output: busy [764088267413000, 364888287954083]. Both runs are created by the service principal of inspire-c98-g1457 (the target App) on my-gcp:
- 364888287954083 "go/inspire - MVP - AI021UC001 Match Duplicate Customer Records - v2" RUNNING since ~47 min
- 764088267413000 dbx_inspire_ai_match_duplicate_customer_records_1df9aba3 RUNNING
The brief forbids installing while a job of the App's service principal runs, and the guard must not be narrowed. I did not cancel runs I do not own.

Step 2 (read only): the brief's lists p1481_gcpfail.txt and p1481_uaefail.txt do not exist on this Arclet (/home/amr.ali/claude/inspire/c97/briefs is absent). Substitute: 10 recent failed my-gcp runs read via get-run-output on task run ids (my-uae not read, nothing submitted):
- 501120011057080 (main): "the notebook has no VALUE_AT_STAKE_FORMULA" -> REQ-1481 class
- 1123945424748503, 1023009194931210 (inspire_task): "Cannot set a DataFrame with multiple columns to the single column rank (_text_and_rank, groupby)" -> group_by class (REQ-1482 candidate)
- 498548355485005 (main): AnalysisException DATATYPE_MISMATCH sum((customer_id IS NULL)) -> other
- 148802341971971 (main): Forbidden missing-value text -> other
- 139806280287838 (main): Invalid top reason ... -> other
- 156216000280760, 628137803281710, 863796136926584: ModuleNotFoundError prophet -> other
- 777660515220460 (readiness): Settings: no step reads act_now_amount ... -> other
No float(None), one-word-domain, SyntaxError/CANNOT_DETERMINE_TYPE or join failure seen in this sample.

Rebuild notes for the next session (work folders are lost on stop):
- wheels: python3 ~/inspire_kit/build_via_proxy.py app/agent/release --out OUT --profile my-gcp --cache ~/inspire_kit/cache; then mkdir A && tar xf OUT/inspire-assets.tar -C A (rc_release --assets needs the EXTRACTED folder).
- python3 app/agent/release/rc_release.py v1.6.2-rc.9 . . --assets A --dry-run (the tag must equal the agent version v1.6.2); then ln -s v1.6.2-rc.9-dry work/v1.6.2-rc.9.
- drive_install.py needs databricks-sdk: python3 -m venv V; V/bin/pip install databricks-sdk; run drive_install.py with V/bin/python.
- settings: rcset_p1481.json (my-gcp, catalog c98_wk8_inst, schema c98_p1481_inst, scratch_app inspire-c98-g1457).

r1 (this session): runs 364888287954083 and 764088267413000 were TERMINATED SUCCESS on my-gcp; wheels rebuilt, dry-run release v1.6.2-rc.9 built from bfbc50a2b (febd13410 content), installed on the existing App inspire-c98-g1457 (my-gcp), installer run 438449101115357 TERMINATED SUCCESS, App RUNNING. App URL https://inspire-c98-g1457-8259555029405006.gcp.databricksapps.com. No App created or deleted.

Rows
REQ-1481 BLOCKED install done (run 438449101115357); class proof (step 3) and walk (step 5) not yet run
REQ-1482 BLOCKED same
REQ-1483 BLOCKED same
REQ-1484 BLOCKED same
REQ-1485 BLOCKED same
Smoke walk (served hash, 1440x900 and 1280x800, console and 4xx/5xx) submitted on the installed build: run 432410469637260, results /Workspace/Users/amr.ali@databricks.com/c98walks/p1481r1/smoke_20261219T170838Z
Not done in this session: step 3 (per-class Discover-to-Preview and join runs) and per-REQ screenshots; no code found failing, no code changed.
r2 (this session): smoke run 432410469637260 SUCCESS: 8 home cells (desktop 1440x900 and laptop 1280x800, light and dark, plus wide and phone) PASS, 0 console errors, 0 4xx/5xx; served-asset-hash vs build NOT yet checked (smoke walk does not read it).
r2: granted the App service principal USE_CATALOG on c98_wk8_data and USE_SCHEMA, SELECT, READ_METADATA on c98_wk8_data.fixture (scratch fixture, no App/job created).
r2: Discover start walk submitted on my-gcp: run 26571078936201 (journey.mjs --phase start, tables c98_wk8_data.fixture.customers,orders,products,payments), results /Workspace/Users/amr.ali@databricks.com/c98walks/p1481r2/p1481r2_20261219T172245Z. A duplicate submit of mine was killed before it submitted.
Rows (unchanged, no class proof yet): REQ-1481..REQ-1485 BLOCKED pending Discover-to-Preview and join runs
r3 (this session): run 26571078936201 SUCCESS: Discover launched on the installed build, session 1797701561867351444, Discover job run 1037519386501824 (RUNNING at 17:36Z). Served assets at that walk: index-DCl4bUAC.js, index-BHxzpTyg.css; 14 start rows PASS, 0 console errors, 0 4xx/5xx (desktop/light only).
r3: submitted review walk (journey --phase review --wait, waits inside the serverless run for Discover) run 601573017214586 on my-gcp, results /Workspace/Users/amr.ali@databricks.com/c98walks/p1481r3/p1481r3_20261219T173827Z. No App/job/alert/dashboard/Genie space created by me. No code changed.
Rows (unchanged): REQ-1481..REQ-1485 BLOCKED pending Preview per class and Generate assets join
r4 (this session): run 601573017214586 SUCCESS on my-gcp. Review walk on session 1797701561867351444: M02 monitor done, R01 list, R02 detail, R03 value all PASS (desktop/light, 0 console errors, 0 4xx/5xx); picked use case "Identify Stale Customer Tiers". Served asset hash was index-DCl4bUAC.js at the r3 walk.
r4: no App SP job was active on my-gcp (checked via active runs). Submitted Build MVP walk (mvp.mjs, desktop, --wait-min 3) on that use case: run 852851457769841 on my-gcp, results /Workspace/Users/amr.ali@databricks.com/c98walks/p1481r4/p1481r4mvp_20261219T175102Z. No App/job/alert/dashboard/Genie space created by me. No code changed.
Rows (unchanged, no class proof yet): REQ-1481..REQ-1485 BLOCKED pending MVP build outcome per class and a Generate assets join
r5 (this session): the brief named run 601573017214586 as the last wait, but the r4 result file's last line waits on 852851457769841 (Build MVP walk), and 601573017214586 is the older review walk already consumed by r4. 852851457769841 is still RUNNING on my-gcp, so there is no outcome to read yet. No code changed; no App/job/alert/dashboard/Genie space created by me. Rows unchanged.
Rows (unchanged): REQ-1481..REQ-1485 BLOCKED pending MVP build outcome per class and a Generate assets join
r6 (this session): run 852851457769841 SUCCESS but its Build MVP walk targeted "Identify Stale Customer Tiers", a use case not in session 1797701561867351444 (list has 6 others); B02/B03 timed out on the missing row, B04-B06 FAIL as a walk targeting error, not an App defect (B01 PASS, 0 console errors, 0 4xx/5xx). No code changed.
r6: submitted Build MVP walk on "Match Duplicate Customer Records" (covers the one-word-domain Match class): run 597597495146381 on my-gcp, results /Workspace/Users/amr.ali@databricks.com/c98walks/p1481r6/p1481r6mvp_20261219T180249Z. No App/job/alert/dashboard/Genie space created by me.
Rows (unchanged, no class proof yet): REQ-1481..REQ-1485 BLOCKED pending MVP build outcome and a Generate assets join
r7 (this session): the brief named run 852851457769841, already consumed by r6. r6's own wait, run 597597495146381, ended INTERNAL_ERROR: walk_job.py missing from its results folder (submit error, the walk never ran; not an App defect). No code changed.
r7: no run of the App service principal was active on my-gcp; resubmitted Build MVP walk on "Match Duplicate Customer Records" (session 1797701561867351444, desktop, --wait-min 3): run 595131209286621 on my-gcp, results /Workspace/Users/amr.ali@databricks.com/c98walks/p1481r7/p1481r7mvp_20261219T180920Z. No App/job/alert/dashboard/Genie space created by me.
Rows (unchanged, no class proof yet): REQ-1481..REQ-1485 BLOCKED pending MVP build outcome and a Generate assets join
r8 (this session): brief's wait 597597495146381 was the r6 submit error already consumed by r7; the live wait was r7's run 595131209286621 (TERMINATED SUCCESS, my-gcp). Walk result: B01 PASS; B02 FAIL "never reached the final Build it Now button": the wizard WAS on Step 4 of 4 but the final button still read "Checking access..." (shot B02_wizard_desktop_light.png), and the walker checked for the button once, 1.5 s after renaming the App. Walker defect (not an App defect): B03-B06 FAIL as a consequence, 0 console errors, 0 4xx/5xx.
r8 fix: mvp.mjs and wkc3mvp.mjs now wait up to 120 s for the final button before declaring it unreachable; test added to app/scripts/live_walk/test/walkmvpstart.test.mjs (fails without the fix: pass 7 fail 1, passes with it: 8/8). noCompanyNames 11/11. Closing grep: other "never reached the final" sites are Generate-button flows (journey_docs, walk526/571/620), out of scope.
Rows (unchanged, no class proof yet): REQ-1481..REQ-1485 BLOCKED pending MVP build outcome and a Generate assets join
r9 (this session): r8 had already resubmitted the Build MVP walk with its walker fix (not recorded in r8's file): run 1064886955480752 "live walk p1481r8mvp" on my-gcp, RUNNING (started 18:22Z), results /Workspace/Users/amr.ali@databricks.com/c98walks/p1481r8/p1481r8mvp_20261219T182032Z, session 1797701561867351444, desktop, --uc "Match Duplicate Customer Records". Run 595131209286621 (the brief's wait) was already consumed by r8 (walker defect, fixed). I did not submit a duplicate (same App and session). No run of the App service principal was active; App RUNNING. No code changed in r9; no App/job/alert/dashboard/Genie space created by me.
Rows (unchanged, no class proof yet): REQ-1481..REQ-1485 BLOCKED pending MVP build outcome per class, the Generate assets join, and the laptop 1280x800 pass
r10 (this session): the brief's wait 595131209286621 was already consumed by r8; r9's real wait, run 1064886955480752 (my-gcp), was TERMINATED SUCCESS. Walk result (desktop, session 1797701561867351444, "Match Duplicate Customer Records"): B01 PASS, B02 PASS (wizard reached Step 4 of 4, 0 console errors, 0 4xx/5xx), B03 FAIL: the wizard's suggested free App name "inspire-live-walk-customer-2" was itself taken (page then offered "-7"), the walker clicked "Use ..." only once, so "All Good, Build it Now" stayed blocked and the click timed out; B04-B06 FAIL as a consequence (MVP cell stayed "Build MVP"). Walker defect, not an App defect.
r10 fix: mvp.mjs now keeps taking the wizard-offered free name (up to 10 times) until none is offered; test added in app/scripts/live_walk/test/walkmvpstart.test.mjs (fails without the fix: pass 8 fail 1; with it 9/9). noCompanyNames 11/11, notebook copies cmp-identical, bundle leaves no diff.
Rows (unchanged, no class proof yet): REQ-1481..REQ-1485 BLOCKED pending MVP build outcome per class, the Generate assets join, and the laptop 1280x800 pass
r10: pushed the walker fix (04c34596c) and submitted Build MVP walk with it: run 776862638864187 "live walk p1481r10mvp" on my-gcp (desktop, session 1797701561867351444, --uc "Match Duplicate Customer Records", --wait-min 25), results /Workspace/Users/amr.ali@databricks.com/c98walks/p1481r10/p1481r10mvp_20261219T183401Z. No App/job/alert/dashboard/Genie space created by me. NOT done yet: per-class proof for REQ-1481..1485, Generate assets join, laptop 1280x800 pass.
r11 (this session): the brief's wait 1064886955480752 (TERMINATED SUCCESS) was already consumed by r10 (walker fix, 04c34596c). r10's real wait, run 776862638864187 "live walk p1481r10mvp" on my-gcp, is still RUNNING, so there is no B02-B06 outcome to read yet. I did not submit a duplicate (same App and session). No code changed; no App/job/alert/dashboard/Genie space created by me.
Rows (unchanged, no class proof yet): REQ-1481 BLOCKED pending MVP build outcome; REQ-1482 BLOCKED same; REQ-1483 BLOCKED same; REQ-1484 BLOCKED same; REQ-1485 BLOCKED same
WAITING 776862638864187 my-gcp when terminal: export results.json and walk.log from /Workspace/Users/amr.ali@databricks.com/c98walks/p1481r10/p1481r10mvp_20261219T183401Z (do not export-dir: it is slow), read B02-B06, then the Generate assets join, laptop 1280x800 pass (mvp.mjs --vp laptop --no-start --uc "Match Duplicate Customer Records"), served hash equals build at both viewports, record each REQ row
r12 (this session): r10 run 776862638864187 (my-gcp) TERMINATED SUCCESS; read results.json and walk.log: B01 PASS, B02 PASS, B03 FAIL (Start button click timed out), B04-B06 FAIL as consequence, 0 console errors, 0 4xx/5xx. Screenshot B03: the wizard's offered name "inspire-live-walk-customer-2" was itself taken and "-7" was offered; meta.usedFreeAppName=1, so the r10 loop clicked once and stopped because the next offer appears only after the page's async name check (seconds). Walker defect, not an App defect.
r12 fix: mvp.mjs waits (up to 12 s) for the next offered free name after each click; test added in app/scripts/live_walk/test/walkmvpstart.test.mjs (fails without the fix, 10/10 with it). noCompanyNames 11/11, notebook copies cmp-identical, bundle leaves no diff. Closing grep: usedFreeAppName loop exists only in mvp.mjs.
r12: pushed walker fix (71641a147) and submitted Build MVP walk "live walk p1481r12mvp" on my-gcp: run 124238948006602 (desktop, session 1797701561867351444, --uc "Match Duplicate Customer Records", --wait-min 25), results /Workspace/Users/amr.ali@databricks.com/c98walks/p1481r12/p1481r12mvp_20261219T191019Z. No App SP job was active before submit. No App/job/alert/dashboard/Genie space created by me (the walk's MVP build creates assets; list and delete them next session per D-33).
Rows (unchanged, no class proof yet): REQ-1481 BLOCKED pending MVP build outcome; REQ-1482 BLOCKED same; REQ-1483 BLOCKED same; REQ-1484 BLOCKED same; REQ-1485 BLOCKED same
WAITING 124238948006602 my-gcp when terminal: export results.json and walk.log from /Workspace/Users/amr.ali@databricks.com/c98walks/p1481r12/p1481r12mvp_20261219T191019Z (not export-dir), read B02-B06, then the Generate assets join, laptop 1280x800 pass (mvp.mjs --vp laptop --no-start --uc "Match Duplicate Customer Records"), served hash equals build at both viewports, record each REQ row, delete the MVP assets the walk built (D-33)
