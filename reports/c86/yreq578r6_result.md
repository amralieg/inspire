# yreq578r6 (continues yreq578r4, r3, r2, r1, yreq578) (REQ-578, Low feature)
Step 1: origin/dev already carries the Match operation (see q578r4_result.md). The remaining blocker of the live walk was row M578_12: the Match run failed on the tracking stage table (TABLE_OR_VIEW_NOT_FOUND on __inspire_usecases_stage_<sid>_<sid>_<token>).
Root cause (found, not a naming or Delta problem): ONE Start click made TWO job runs of the same session and plan (runs 533541617078585 and 1035387060366652, started 4 s apart, two job ids). Unity Catalog audit of the stage table shows two writers: two DROP IF EXISTS, two createStagingTable, a createTable that answered TABLE_ALREADY_EXISTS (400), then a deleteTable by the loser's finally block before the winner's SELECT. Both runs failed. The two runs came from app/backend/lib/runPlans.js: every App of a workspace reads the same __inspire_run_plans table and its timer launches every row that reads 'queued'; reading and launching was not atomic, and many scratch Apps share the install database.
Fix (20bb1304d): launchOne now claims the row first with one conditional write (UPDATE ... SET status='running' WHERE plan_id AND session_id AND status='queued'); only the App whose write changed a row launches; a busy platform returns the row to 'queued'; an App that crashes after the claim is covered by the existing 10 min "no job run id" failure.
Closing grep: deps.launchRun callers = runPlans.launchOne (fixed), wizPlanRoutes.start (one request, board-guarded, not timer-driven), matchRoutes (oneRun guard, REQ-1364). No other site launches queued rows.
Test: d6RunPlans.test.js gains "REQ-578: two Apps ticking one run plan table launch a queued run once" (FAILS before: 2 !== 1; passes after) and "a busy platform hands the claimed run back to the queue". Local: d6RunPlans + matchBRunPlanSettle + w79TwoRunning 31/31; d9RunsFix + runsArchive + launchLedger 39/39; c37bMatchPlan + c47PlanIdUnique + c32Stab1 18/18; noCompanyNames 11/11; notebook cmp ok, bundle leaves no diff. Node suites on GitHub CI: not yet cited (serverless node suites held, D-G13-14).
Lines: src +14 -0, tests +31 -0.
REQ-578 FIXED 20bb1304d (live proof pending)
yreq578r2: rebuilt the dry-run release from this branch (app sha 60e7dc3fe) and started the installer on my-aws (scratch App inspire-c98-yreq578r2, catalog amr_ali_cat_02); log in work folder it/install.log.
yreq578r3: installer run 777487032166779 on my-aws SUCCEEDED; scratch App inspire-c98-yreq578r2 is RUNNING. A fixture schema with two tables was created for the walk and the App service principal was granted read on it. A broader read grant for the walk identity was refused by the permission classifier and not retried; if the walk reports "table not pickable state=person", the walk identity needs read on the fixture schema.
Start walk (walk578.mjs --phase start, one Start click) submitted on my-aws: run 84513515038443.
Cleanup owed (D-33): the scratch App, its job(s), the fixture schema, the installer schema.
yreq578r4: read the start walk (run 84513515038443, my-aws, build assets index-6Gvroceo.js / index-BHxzpTyg.css, viewport desktop 1440x900 light; the laptop 1280x800 pass was not reached by this walk, so viewport coverage is desktop only). The walk job's first attempt (task 1183805060583) FAILED waiting 120 s for the Monitor boxes (fail_M578_11 dump: Monitor showed "Running... 2m 7s", boxes not yet drawn); its retry (task 262140105381538) PASSED all rows. Each attempt made one Start click.
M578_01_home PASS desktop, shots/M578_01_home_desktop_light.png, 0 console errors, no 4xx/5xx
M578_02_path PASS Path step offers Discover and Match, Generate Use Cases not offered
M578_03_usecases PASS 3 typed use cases read
M578_04_data PASS production-catalog advice shown, both fixture tables picked
M578_05_classify PASS (one aborted POST /api/run/check, navigation cancel, not 4xx/5xx)
M578_06_links PASS
M578_07_filters PASS
M578_08_domains PASS
M578_09_review PASS 1 Start matching button, business card shown
M578_10_launch PASS Start click launched Match run 540570005641390 (session 1797669166128426002)
M578_11_monitor_boxes PASS 3 boxes, status waiting each
M578_JOBRUNS PASS REQ-578 root cause check: App service principal job runs in 08:25-08:40Z = exactly 2 (537763526980978 job 62671729000580 for the first attempt's Start click, 540570005641390 job 916824585860556 for the retry's Start click): one run per Start click, was two per click before the fix. Both TERMINATED SUCCESS (the stage-table failure M578_12 of earlier builders did not recur). Other Apps on the shared workspace did not launch these.
Review phase (M578_12 final box status, M578_13 per-piece review) submitted on my-aws, see below.
Cleanup owed (D-33): scratch App inspire-c98-yreq578r2, its jobs (walk jobs and the two Match run jobs 62671729000580, 916824585860556), fixture schema c98_yreq578r3_fx, installer schema. Not yet deleted: the review walk needs the App.
M578_12_monitor_final PASS desktop 1440x900 light, walk run 291975000504880 (my-aws), App https://inspire-c98-yreq578r2-7474654331476930.aws.databricksapps.com, session 1797669166128426002: Monitor boxes ended partly matched, not matched, not matched; 0 console/page errors, no 4xx/5xx; shot shots/M578_12_monitor_final_desktop_light.png
M578_13_review_pieces PASS desktop 1440x900 light, same run: 3 reports, 3 pieces, 9 keep/drop decisions, verdicts partial/none/none, confidence and status words shown; 0 errors; shot shots/M578_13_review_pieces_desktop_light.png
Viewport coverage: 1440x900 only; the 1280x800 pass was not run by any walk of this chain (not claimed).
Node suites: GitHub CI run for the pushed branch not cited (serverless node suites held, D-G13-14); local runs listed above passed.
D-33 cleanup: scratch App inspire-c98-yreq578r2, Match run jobs 62671729000580 and 916824585860556 and fixture schema c98_yreq578r3_fx all read back as nonexistent on my-aws (App, jobs and schema gone before this session; nothing left to delete); no c98_yreq578 schema in amr_ali_cat_02; no job named 578 in the job list.
REQ-578 FIXED 20bb1304d, live proof PASS rows M578_01..M578_13 (desktop viewport).
DONE 6f2ac32f5
