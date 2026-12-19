# h587r13 result (continues h587r12; rows copied) (REQ-587, REQ-579)


Base: origin/dev c873f7c8a. Earlier attempts read: wb25r2 (newest, WAITING), wb25r1, wb25. Code changes: 0 lines added/removed (src, tests); origin/dev already carries the REQ-587 wizard work (git log origin/dev --grep REQ-587; e.g. a25e3d0d9, c24391c90, 3b055444d).
Step 1: wizard part is on dev. Live evidence from the inherited scratch App inspire-c98-wb25 (my-uae, build v1.6.2-rc.8 of d3e8b1a94): wizard W01-W09 at 1440x900 PASS (run 810538258116186) and 1280x800 PASS (run 1032192328735044), 0 console errors, 0 4xx/5xx. Not yet proven: Runs page and Match run (review walks below).
Inherited runs on my-uae at 10:44Z: review desktop 673378637543260 RUNNING 84 min, review laptop 863331795041971 RUNNING 83 min (walk task has no result files yet), docs 539633671476572 SUCCESS (REQ-549/559, not mine), franchises 764227412222177 FAILED (REQ-558, not mine).
D-33 list (nothing deleted yet, the review walks still use them): App inspire-c98-wb25, schema amrali_wwi.c98_wb25_src, folder /Users/amr.ali@databricks.com/c98wb25, Discover jobs of sessions 1797670164564111824, 1797670506845996684, the franchises session.

REQ-587 PARTIAL dev-based d3e8b1a94 wizard PASS 1440x900 + 1280x800 (see above); Runs page + Match run pending runs 673378637543260 and 863331795041971

h587r1 (continuation): runs 673378637543260 (desktop) and 863331795041971 (laptop) both FAILED at 12:32Z and 12:34Z. Root cause (walk logs, results.json, shot): the walk waited about 95 min on the Monitor ("job=?" every poll), the walk's OAuth bearer token (minted once at job start, 1 h life) expired, the page ended on the workspace login redirect, M02 FAIL, then openReview timed out 60 s waiting for a "Select ..." checkbox (journey.mjs:201). Session 1797670164564111824 was already done and has 15 use cases (8 meet the bar), so the wait was not needed. Walker/infra failure, not a REQ-587 product failure; 0 src lines changed.
Resubmitted once with no --wait, on my-uae (same App, so the installed build is unchanged): desktop run 648279848195403 (results h587r1rv_20261219T123846Z), laptop run 26470579276892 (results h587r1rvl_20261219T124004Z).
REQ-587 PARTIAL wizard PASS (see above); Runs page + Match run pending runs 648279848195403 and 26470579276892
D-33 list (still open, review walks use them): App inspire-c98-wb25, schema amrali_wwi.c98_wb25_src, folder /Users/amr.ali@databricks.com/c98wb25, Discover jobs of the wb25 sessions.

## h587r2 (continuation)
Runs 648279848195403 (desktop) and 26470579276892 (laptop) on my-uae both TERMINATED SUCCESS. Exported results.json from h587r1rv_20261219T123846Z and h587r1rvl_20261219T124004Z: rows R01_list, R02_detail, R03_value all PASS, 0 console errors, 0 page errors, 0 4xx/5xx (session 1797670164564111824, 15 use cases, App inspire-c98-wb25). The earlier login-redirect failure did not recur.
Finding: those review walks cover the Review tab and Value only. They do not open the Runs page or a Match run, and both results.json label every row viewport "desktop" (the laptop walk's rows carry no 1280x800 label), so they do not prove REQ-587's Runs page / Match run rows. I submitted the walkers that do: walk633 (Runs page cards, both viewports in one run) and walk579 (Match run Monitor).
R01_list_review PASS build v1.6.2-rc.8 d3e8b1a94, App inspire-c98-wb25, run 648279848195403, shot R01_list_desktop_light.png (not a REQ-587 row, context only)
REQ-587 PARTIAL wizard PASS (inherited, both viewports); Review walks PASS but do not cover Runs page or Match run; Runs page walk run 447651330695627 (walk633, both viewports, results h587r2rp_20261219T124751Z) and Match run walk run 646770299885665 (walk579, results h587r2mr_20261219T124914Z) submitted on my-uae at 12:50Z, pending.
D-33 list (open): App inspire-c98-wb25, schema amrali_wwi.c98_wb25_src, folder /Users/amr.ali@databricks.com/c98wb25, Discover jobs of the wb25 sessions, the Match run job started by walk579 (run id in its log MATCH_RUN).

## h587r3 (continuation)
REQ-633_desktop PASS Runs page cards show status chip and run stats, 1440x900, App inspire-c98-wb25 (build v1.6.2-rc.8 d3e8b1a94, my-uae), run 447651330695627, shot REQ-633_desktop.png, 0 console errors, 0 4xx/5xx
REQ-633_laptop PASS same walk at 1280x800, run 447651330695627, shot REQ-633_laptop.png, 0 console errors, 0 4xx/5xx
REQ-579_desktop FAIL run 646770299885665 (and its first attempt): the Match run started with params {} and failed validation "UC Metadata is required when discovering use cases", so the Monitor showed a Failed card, no [data-match-boxes]. Root cause: walker bug in app/scripts/live_walk/walk579.mjs (the wizard sends 01_uc_metadata, MatchReviewStep.jsx; the walker did not). Product not at fault.
Fix: walk579.mjs sends --scope as 01_uc_metadata; test in app/scripts/live_walk/test/walk579.test.mjs fails on the old walker (1 fail) and passes now (3 pass). Commit on this branch (test: REQ-579 walker sends the data scope).
Resubmitted once on my-uae (infra was fine, walker input fixed): run 710757586865160, results h587r3mr_20261219T130521Z, with --scope of the scratch schema.
REQ-587 PARTIAL wizard PASS, Runs page PASS (both viewports); Match run pending run 710757586865160
D-33 list (open, the Match walk uses them): App inspire-c98-wb25, schema amrali_wwi.c98_wb25_src, folder /Users/amr.ali@databricks.com/c98wb25, Discover jobs of the wb25 sessions, Match run jobs (sessions 1797684876605987791 run 213869558526317 and 1797684676768366820 run 1107688703793275, failed) plus the new one.

## h587r4 (continuation)
Run 710757586865160 (my-uae) failed: walk579.mjs rc=1 in both viewports, "Monitor shows no [data-match-boxes] for the Match run", 0 console errors, 0 page errors, 0 4xx/5xx. Match run started (start_status 200). Not infrastructure. The page text at failure shows the Monitor 59 s into the run: "Waiting for the first step".
Root cause (product): app/frontend/src/components/match/MatchMonitorBoxes.jsx polled match/result only while state was "running". The route answers state "none" (no inputs) until the agent writes __inspire_match_input, which happens after the run starts, so the first read said "none", polling stopped and the boxes never rendered without a page reload.
Fix: poll while state is "none" too, bounded to 20 polls (5 min) so a non-Match run stops asking. Test: frontend/test/c38d02MatchBox.test.mjs, new REQ-579 case fails on the old component (1 fail) and passes now (6 pass). Closing grep: the same "running"-only pattern also exists in MatchResultsPanel.jsx:74 (Review panel, opened after a run exists; not changed, not the REQ-579 row).
REQ-579_desktop FAIL (before fix) run 710757586865160 build v1.6.2-rc.8 d3e8b1a94, first file MatchMonitorBoxes.jsx; fix needs a new build installed to re-walk
REQ-579_laptop FAIL (before fix) same run

## h587r5 (continuation)
The h587r4 App (inspire-c98-wb25), its schema and folder no longer exist on my-uae, so the REQ-579 fix (35d6348f9, MatchMonitorBoxes polls while state is none) needs a fresh install. Built a dry-run release v1.6.2-rc.8-dry of branch head 35d6348f9 and submitted the workspace installer on my-uae as scratch App inspire-c98-h587r5 (catalog amrali_wwi, folder /Users/amr.ali@databricks.com/c98h587r5): installer run 579370644821816. Source schema amrali_wwi.c98_h587r5_src (4 tables) created for the Match scope.
D-33 list (open): App inspire-c98-h587r5, schema amrali_wwi.c98_h587r5_src, install schema/catalog objects of the installer in amrali_wwi, folder /Users/amr.ali@databricks.com/c98h587r5, installer job, Match run jobs of the walk.
REQ-579_desktop BLOCKED re-walk pending installer run 579370644821816 (fix not yet walked)
REQ-579_laptop BLOCKED re-walk pending installer run 579370644821816

## h587r6 (continuation)
Installer run 579370644821816 (my-uae) failed: infrastructure, not product. Error: "Create failed: Failed to create app inspire-c98-h587r5. Workspace 3642885996758754 has reached the maximum limit of 100 apps." (my-uae holds 100 Apps; Apps of other builders are not mine to delete, so none were deleted.)
Resubmitted once on my-gcp (99 Apps, one free slot): dry-run release v1.6.2-rc.8-dry of branch head 20b04a6da (leak scan 0 hits), scratch App inspire-c98-h587r6, catalog amrali_wwi, folder /Users/amr.ali@databricks.com/c98h587r6, installer run 826996811646621. Source schema amrali_wwi.c98_h587r6_src created on my-gcp (4 tables) for the Match scope.
D-33 list (open): App inspire-c98-h587r6, schema amrali_wwi.c98_h587r6_src, installer schema/objects in amrali_wwi, folder /Users/amr.ali@databricks.com/c98h587r6, installer job, Match run jobs of the walk; the leftover my-uae h587r5 schema amrali_wwi.c98_h587r5_src and folder /Users/amr.ali@databricks.com/c98h587r5 (App was never created).
REQ-579_desktop BLOCKED re-walk pending installer run 826996811646621
REQ-579_laptop BLOCKED re-walk pending installer run 826996811646621

## h587r7 (continuation)
Installer run 826996811646621 (my-gcp) failed: infrastructure. Quoted error: "Create failed: Failed to create app inspire-c98-h587r6. Workspace 8259555029405006 has reached the maximum limit of 100 apps." (my-gcp holds 100 Apps; none of them mine to delete.) my-uae had 99 Apps at 13:50Z and the amrali_wwi catalog, so resubmitted once there: dry-run release v1.6.2-rc.8-dry of branch head 4a3525c4b (leak scan 0 hits), scratch App inspire-c98-h587r7, folder /Users/amr.ali@databricks.com/c98h587r7, installer run 213708102637396 on my-uae. Scope schema: the leftover amrali_wwi.c98_h587r5_src on my-uae (4 tables) is reused.
D-33 list (open): App inspire-c98-h587r7 (my-uae), schema amrali_wwi.c98_h587r5_src (my-uae), folder /Users/amr.ali@databricks.com/c98h587r5 and c98h587r7 (my-uae), installer job, Match run jobs of the walk; schema amrali_wwi.c98_h587r6_src and folder c98h587r6 on my-gcp (App never created).
REQ-579_desktop BLOCKED re-walk pending installer run 213708102637396
REQ-579_laptop BLOCKED re-walk pending installer run 213708102637396

## h587r8 (continuation)
Installer run 213708102637396 (my-uae) SUCCESS; App inspire-c98-h587r7 RUNNING (build v1.6.2-rc.8-dry of 4a3525c4b). Granted the App SP USE CATALOG on amrali_wwi and USE SCHEMA/SELECT/READ METADATA on amrali_wwi.c98_h587r5_src (SQL on my-uae warehouse; the grant_walk_identity.py plan is catalog-wide, schema-scoped is narrower). No active run of the App SP before submit. Submitted walk579.mjs with --scope amrali_wwi.c98_h587r5_src on my-uae: run 50357371198913, results h587r8_20261219T140741Z.
REQ-579_desktop BLOCKED walk run 50357371198913 pending
REQ-579_laptop BLOCKED walk run 50357371198913 pending
D-33 list (open): App inspire-c98-h587r7 (my-uae), schema amrali_wwi.c98_h587r5_src, folders c98h587r5 and c98h587r7 (my-uae), installer job, Match run jobs of the walk; schema amrali_wwi.c98_h587r6_src and folder c98h587r6 on my-gcp.

## h587r9 (continuation)
Run 50357371198913 (my-uae) failed: walker submit error, not infrastructure and not product. Task logs (both viewport tasks, rc=1): "Error: Cannot find module '/home/spark-.../walk/pw/scripts/live_walk/walk579.mjs'" (MODULE_NOT_FOUND). Root cause: h587r8 passed the script as scripts/live_walk/walk579.mjs; submit_walk.py uploads the folder to _scripts and walk_task.sh runs $W/pw/<SCRIPT> with the .mjs files copied flat, so the script argument is the bare file name walk579.mjs. The App URL h587r8 passed also lacked ".14" (the App serves at inspire-c98-h587r7-3642885996758754.14.azure.databricksapps.com). No Match run was started, so there is nothing to cancel from it. No code change (the walker and product are unchanged).
App inspire-c98-h587r7 (my-uae) RUNNING, build v1.6.2-rc.8-dry of 4a3525c4b; no active run of its service principal before submit. Resubmitted once: run 975160972736595 on my-uae, results /Workspace/Users/amr.ali@databricks.com/c98h587r7/walks/h587r9_20261219T142309Z, --scope amrali_wwi.c98_h587r5_src.
REQ-579_desktop BLOCKED walk run 975160972736595 pending
REQ-579_laptop BLOCKED walk run 975160972736595 pending
D-33 list (open): App inspire-c98-h587r7 (my-uae), schema amrali_wwi.c98_h587r5_src, folders c98h587r5 and c98h587r7 (my-uae), installer job, Match run job of the walk; schema amrali_wwi.c98_h587r6_src and folder c98h587r6 on my-gcp.

## h587r10 (continuation)
Run 975160972736595 (my-uae) ran the walk twice (attempt rc=1 both, runs 838597871699935 and 500629516956067): not infrastructure. Both viewports: "Monitor shows no [data-match-boxes] for the Match run", 0 console errors, 0 4xx/5xx; the page text was "getting ready ... Waiting for the first step" (results.json of h587r9_20261219T142309Z). The Match run started (MATCH_SESSION 1797690526083537132, MATCH_RUN 274353107979073).
Root cause: MonitorPage.jsx mounted MatchMonitorBoxes only when `session` (the /api/inspire/session row) existed; a Match run has no session row until the agent starts, but match/start writes the inputs before launch, so the boxes were available and withheld. Fix: mount on sessionId alone (MatchMonitorBoxes already renders nothing for a non-Match run). One site (closing grep: one `<MatchMonitorBoxes` mount, no `session &&` gate). Test: frontend/test/c38d02MatchBox.test.mjs extended, failed before (AssertionError: the mount must not wait for the session row), 7/7 pass after. Lines: src +1/-1, tests +8/-0.
REQ-579_desktop FAIL walk run 975160972736595 (build 4a3525c4b); fix on this branch, re-walk needs a new build install
REQ-579_laptop FAIL walk run 975160972736595 (build 4a3525c4b); fix on this branch, re-walk needs a new build install

## h587r11 (continuation)
h587r10 never recorded its own install: its installer run 115582452241423 (my-uae) FAILED, infrastructure. Quoted error: "Create failed: Failed to create app inspire-c98-h587r7. Workspace 3642885996758754 has reached the maximum limit of 100 apps." (my-uae and my-gcp hold 100 Apps; my-aws held 99.) Run 975160972736595 itself was already root-caused by h587r10 (MonitorPage.jsx mount gate, fixed at 73e322c41), so no second diagnosis.
Resubmitted once on my-aws (the only profile with a free App slot): release v1.6.2-rc.8-dry built from 73e322c41 (leak scan 0 hits), scratch App inspire-c98-h587r11, catalog amr_ali_cat, folder c98h587r11.
Installer run 70854439474142 (my-aws) submitted 14:45Z; source schema amr_ali_cat.c98_h587r11_src created (customer, orders, lineitem, part, 2000 rows each, from samples.tpch) for the Match scope.
REQ-579_desktop BLOCKED re-walk pending installer run 70854439474142 (fix 73e322c41 not yet walked)
REQ-579_laptop BLOCKED re-walk pending installer run 70854439474142
D-33 list (open): App inspire-c98-h587r11 (my-aws), schema amr_ali_cat.c98_h587r11_src, installer objects in amr_ali_cat, folder /Users/amr.ali@databricks.com/c98h587r11 (my-aws), installer job, Match run job of the walk; leftovers from earlier builders on my-uae (App inspire-c98-h587r7, schema amrali_wwi.c98_h587r5_src, folders c98h587r5 and c98h587r7) and my-gcp (schema amrali_wwi.c98_h587r6_src, folder c98h587r6; App never created).
WAITING 70854439474142 my-aws when the installer run ends: confirm it succeeded, grant the App SP USE CATALOG on amr_ali_cat and USE SCHEMA/SELECT/READ METADATA on amr_ali_cat.c98_h587r11_src, confirm served build (73e322c), submit walk579.mjs with --scope amr_ali_cat.c98_h587r11_src via submit_walk.py on my-aws (script path relative to the uploaded folder as h587r9 found: no scripts/live_walk prefix; --base /Workspace/Users/amr.ali@databricks.com/c98h587r11/walks; '--' before the walk args), then D-33 cleanup

## h587r12 (continuation)
Run 70854439474142 (my-aws) FAILED, infrastructure: "RuntimeError: Create failed: Failed to create app inspire-c98-h587r11. Workspace 7474654331476930 has reached the maximum limit of 100 apps." (inspire_setup.py step_create_app_and_find_sp). Not a product failure.
my-uae had dropped to 98 Apps; D-33: deleted this chain's own leftover App inspire-c98-h587r7 on my-uae (delete accepted, state DELETING). Resubmitted once on my-uae (my-aws and my-gcp are at 99-100): dry-run release v1.6.2-rc.8 built from 0eabcbc47 (app code identical to 73e322c41, docs-only commits on top; leak scan 0 hits), scratch App inspire-c98-h587r12, catalog amrali_wwi, folder c98h587r12. Installer run 160210144130685 (my-uae) submitted 14:57Z.
REQ-579_desktop BLOCKED re-walk pending installer run 160210144130685 (fix 73e322c41 not yet walked)
REQ-579_laptop BLOCKED re-walk pending installer run 160210144130685
D-33 list (open): App inspire-c98-h587r12 (my-uae), installer objects in amrali_wwi, folder /Users/amr.ali@databricks.com/c98h587r12 (my-uae), installer job, Match run job of the walk; leftovers: schema amrali_wwi.c98_h587r5_src (reused as the walk source scope), folders c98h587r5, c98h587r7 (my-uae), schema amrali_wwi.c98_h587r6_src and folder c98h587r6 (my-gcp), schema amr_ali_cat.c98_h587r11_src and folder c98h587r11 (my-aws). Deleted: App inspire-c98-h587r7 (my-uae).
WAITING 160210144130685 my-uae when the installer run ends: confirm it succeeded, grant the App SP USE CATALOG on amrali_wwi and USE SCHEMA/SELECT/READ METADATA on amrali_wwi.c98_h587r5_src (grant_walk_identity.py), confirm served build (73e322c app code), submit walk579.mjs with --scope amrali_wwi.c98_h587r5_src via submit_walk.py on my-uae (script path relative to the uploaded folder, no scripts/live_walk prefix; --base /Workspace/Users/amr.ali@databricks.com/c98h587r12/walks; '--' before the walk args), then D-33 cleanup

## h587r13 (continuation)
Installer run 160210144130685 (my-uae) SUCCESS; App inspire-c98-h587r12 RUNNING (v1.6.2-rc.8 dry-run from 0eabcbc47; app code identical to 73e322c41, git diff empty). Granted the App SP USE CATALOG on amrali_wwi and USE SCHEMA/SELECT/READ METADATA on amrali_wwi.c98_h587r5_src (SQL on my-uae, verified with SHOW GRANTS; grant_walk_identity.py only prints catalog-wide plans). No active run of the App SP before submit.
Submitted walk579.mjs with --scope amrali_wwi.c98_h587r5_src via submit_walk.py on my-uae: run 579516492931888, results /Workspace/Users/amr.ali@databricks.com/c98h587r12/walks/h587r13_20261219T150736Z.
REQ-579_desktop BLOCKED walk run 579516492931888 pending
REQ-579_laptop BLOCKED walk run 579516492931888 pending
D-33 list (open): App inspire-c98-h587r12 (my-uae), installer objects in amrali_wwi, folders c98h587r5, c98h587r7, c98h587r12 (my-uae), schema amrali_wwi.c98_h587r5_src, installer job, Match run job of the walk; schema amrali_wwi.c98_h587r6_src and folder c98h587r6 (my-gcp); schema amr_ali_cat.c98_h587r11_src and folder c98h587r11 (my-aws).
WAITING 579516492931888 my-uae when the run ends: workspace-export results.json and shots from the results folder above, write REQ-579 PASS/FAIL for both viewports (confirm served build), then D-33 cleanup of the list above
