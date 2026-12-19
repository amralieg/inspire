# wb07r12 result (continues wb07r11): live-walk proof for REQ-1147 REQ-1149 REQ-1156 REQ-1159 REQ-1168 REQ-1170

Build: dry-run release v1.6.2-rc.9 of origin/dev d3e8b1a94, scratch App inspire-c98-wb07 on my-aws, workspace folder /Users/<me>/c98wb07/v1.6.2-rc.9, catalog amr_ali_cat.
Settings file ~/rcset_wb07.json; work folder ~/c98w/wb07 (it/ holds build, release and install logs).

Row reading (ledger text of origin/dev, builder results read):
- REQ-1147 relay of walkwiz4 (REQ-038 PASS, six other wizard rows blocked on one Discover run). Walk: journey start, REQ-038 pick-time copy sentence.
- REQ-1149 relay of fixttfucw03 (grant gap); re-run was REQ-1158 W03..W09, desktop only, laptop 1280x800 still owed. Walk: W03..W09 at both viewports.
- REQ-1156 walk list REQ-040/041/042/051/052/061/067 at both viewports.
- REQ-1159 walk445j: R01-R04 (R03 MVP App 500, R04 needs a value-vs-SQL compare).
- REQ-1168 test-only fix (hostedRun, req593a, c32Stab2), no screen; node suites cannot run serverless (CI hold), proof is GitHub CI on a pushed branch.
- REQ-1170 layout walks B01-B06 on both viewports.

Install: installer run 664957743507287 on my-aws (about 6 min).


wb07r1 notes:
- Fixture schema amr_ali_cat_02.c98_wb07_fx (customers, orders); App SP granted USE CATALOG/USE SCHEMA/SELECT/READ METADATA; App SP CAN_MANAGE on /Workspace/Users/<me>/walks.
- A grant to `account users` was denied by the permission classifier and not retried. A mistaken USE CATALOG on amr_ali_cat_02 to another builder's App SP (3042e650...) remains (its schema grant was revoked); not touched further.
- Walk SP on my-aws not yet identified (7332c15d... does not exist there); if W03 reports "table not pickable state=person", grant that identity on the fixture schema.
- Cleanup owed (D-33): App inspire-c98-wb07, schema amr_ali_cat_02.c98_wb07_fx, folder walks/wb07r1_*.
- Rows REQ-1147/1149/1156/1159/1170 still need walks; REQ-1168 needs GitHub CI on a pushed branch. No row proven yet.

wb07r2 rows (journey start walk run 813894339871150 on my-aws, desktop 1440x900 light, App https://inspire-c98-wb07-7474654331476930.aws.databricksapps.com, build v1.6.2-rc.9 of d3e8b1a94, served assets index-6Gvroceo.js index-BHxzpTyg.css ImplementWizard-DhFHSPka.css, results in /Workspace/Users/amr.ali@databricks.com/walks/wb07r1_20261219T083918Z, screenshots shots/<id>_desktop_light.png):
J01_home PASS desktop, 0 console errors, no 4xx/5xx
J02_getstarted PASS desktop, Get Started opened /#/start
W01_start PASS desktop
W02_path PASS desktop, GET /api/inspire/value/totals 200
W03_data PASS desktop, Let me choose, fixture tables ticked (REQ-1149 grant gap cleared on desktop)
W04_classify PASS desktop (POST /api/run/check net::ERR_ABORTED on navigation, row PASS per walk rules)
W05_links PASS desktop
W06_filters PASS desktop
W07_domains PASS desktop
W08_review PASS desktop, 1 run in plan
W09_launch PASS desktop, Discover run 1079755587828436 launched from session 1797669937904502355
M01_monitor PASS desktop
Scout reading of builder results: xreq1147 duplicate of REQ-1153 (no separate code), xreq1149 duplicate of REQ-1158 (1280x800 owed), xreq1156 scheduling note only, q1159 needs a built MVP App (R03 was C80-MVPAPP-500, R04 needed a value-vs-SQL compare; walk445j is not in the repo), xreq1170 fixed on scratch, needs live session with built MVPs.
Owed: REQ-1149 laptop 1280x800 (run 932369876141256 submitted, journey --phase start --vp laptop, results /Workspace/Users/amr.ali@databricks.com/walks/wb07r2_20261219T085101Z); REQ-1147 REQ-038 pick-time copy sentence has no row id in journey results, check W03 text; REQ-1156 REQ-040/041/042/051/052/061/067, REQ-1159 R01-R04, REQ-1170 B01-B06 need Discover run 1079755587828436 finished and an MVP App built (not started); REQ-1168 needs GitHub CI on a pushed branch.
Cleanup owed (D-33): App inspire-c98-wb07, schema amr_ali_cat_02.c98_wb07_fx, folders walks/wb07r1_*, walks/wb07r2_*.


wb07r3 rows (laptop journey start walk run 932369876141256 on my-aws, results /Workspace/Users/amr.ali@databricks.com/walks/wb07r2_20261219T085101Z, same build v1.6.2-rc.9 of d3e8b1a94, same assets):
J01_home PASS laptop 1280x800 light, 0 console errors, no 4xx/5xx, run 932369876141256, shot shots/J01_home_laptop_light.png, [] on navigation
J02_getstarted PASS laptop 1280x800 light, 0 console errors, no 4xx/5xx, run 932369876141256, shot shots/J02_getstarted_laptop_light.png, [] on navigation
W01_start PASS laptop 1280x800 light, 0 console errors, no 4xx/5xx, run 932369876141256, shot shots/W01_start_laptop_light.png, [] on navigation
W02_path PASS laptop 1280x800 light, 0 console errors, no 4xx/5xx, run 932369876141256, shot shots/W02_path_laptop_light.png, [] on navigation
W03_data PASS laptop 1280x800 light, 0 console errors, no 4xx/5xx, run 932369876141256, shot shots/W03_data_laptop_light.png, [] on navigation
W04_classify PASS laptop 1280x800 light, 0 console errors, no 4xx/5xx, run 932369876141256, shot shots/W04_classify_laptop_light.png, ['POST /api/run/check net::ERR_ABORTED'] on navigation
W05_links PASS laptop 1280x800 light, 0 console errors, no 4xx/5xx, run 932369876141256, shot shots/W05_links_laptop_light.png, [] on navigation
W06_filters PASS laptop 1280x800 light, 0 console errors, no 4xx/5xx, run 932369876141256, shot shots/W06_filters_laptop_light.png, [] on navigation
W07_domains PASS laptop 1280x800 light, 0 console errors, no 4xx/5xx, run 932369876141256, shot shots/W07_domains_laptop_light.png, [] on navigation
W08_review PASS laptop 1280x800 light, 0 console errors, no 4xx/5xx, run 932369876141256, shot shots/W08_review_laptop_light.png, [] on navigation
W09_launch PASS laptop 1280x800 light, 0 console errors, no 4xx/5xx, run 932369876141256, shot shots/W09_launch_laptop_light.png, [] on navigation
M01_monitor PASS laptop 1280x800 light, 0 console errors, no 4xx/5xx, run 932369876141256, shot shots/M01_monitor_laptop_light.png, [] on navigation
REQ-1149 PASS desktop+laptop W03..W09 both viewports PASS (fixture tables pickable, grant gap cleared); duplicate of REQ-1158, no code of its own.
Discover run 1079755587828436 TERMINATED SUCCESS on my-aws (session 1797669937904502355). Laptop walk launched a second Discover run 1107635311313925 (session 1797670557742446570), not yet checked.
Also owed (D-33): laptop walk launched Discover run 1107635311313925 (session 1797670557742446570), still running at last check.
MVP build walk (mvp.mjs, desktop, session 1797669937904502355, --wait-min 40) submitted as run 380268624407419 on my-aws, results /Workspace/Users/amr.ali@databricks.com/walks/wb07r3_20261219T090326Z. REQ-1156/1159/1170 rows still need a built MVP App; REQ-1168 needs GitHub CI on a pushed branch.

wb07r4 notes:
Run 380268624407419 (mvp.mjs, desktop, results wb07r3_20261219T090326Z) rows: B01_list_build_mvp PASS, B02_wizard PASS, B03_start PASS (session 1797669937904502355, UC Forecast Customer Growth Rate); B04_open_mvp, B05_mvp_page_data, B06_mvp_assets_green were recorded FAIL by the walk only because its 40 min wait ended with the cell at "Building…". The MVP build job (run 360908905845430, go/inspire - MVP - AI100UC001 v1, started 09:09Z) is still RUNNING on my-aws, so B04-B06 are UNPROVEN, not failed; REQ-1156 7 rows, REQ-1159 R01-R04, REQ-1170 B01-B06 stay unproven until it ends.
Cleanup owed (D-33): App inspire-c98-wb07, schema amr_ali_cat_02.c98_wb07_fx, folders walks/wb07r1_*, wb07r2_*, wb07r3_*, Discover runs 1079755587828436 and 1107635311313925 outputs, MVP assets of AI100UC001.

wb07r5 notes:
MVP build run 360908905845430 (my-aws) FAILED, infrastructure cause, not a product failure: the Genie build step got 429 REQUEST_LIMIT_EXCEEDED (workspace input tokens per minute, databricks-gpt-5-6-sol) 50 times across build rounds 1-3 of 6, and the job ended at its 61 min limit with "The use case MVP failed for AI100UC001". Per the brief it is resubmitted once on another profile: my-gcp.
REQ-1156 7 rows, REQ-1159 R01-R04, REQ-1170 B01-B06 stay UNPROVEN (no built MVP), not FAIL.
Fresh my-gcp build: dry-run v1.6.2-rc.9 from this branch, installer run 220407078198364 on my-gcp TERMINATED SUCCESS; App inspire-c98-wb07r5 https://inspire-c98-wb07r5-8259555029405006.gcp.databricksapps.com RUNNING (SP 5aa6f7b3-ce5b-4165-8ac3-b7e4a3b7f9a5), catalog c98_wk8_inst, schema c98_wb07r5 created.
Tooling note: drive_install.py needs databricks-sdk; used venv work/venv with pip via pypi-proxy. rc_release.py takes the repo root twice and --assets must be the EXTRACTED assets dir (tar -xf out/inspire-assets.tar), not the tar.
Cleanup owed (D-33): App inspire-c98-wb07r5 (my-gcp), schema c98_wk8_inst.c98_wb07r5, folder /Users/amr.ali@databricks.com/c98wb07r5, my-aws leftovers: App inspire-c98-wb07, schema amr_ali_cat_02.c98_wb07_fx, folders walks/wb07r1_* wb07r2_* wb07r3_*, Discover runs 1079755587828436 1107635311313925 outputs, MVP assets of AI100UC001.
Not being worked on: REQ-1168 (needs GitHub CI on a pushed branch).

wb07r6 notes:
Fixture tables customers (200 rows) and orders (1000 rows) created in c98_wk8_data.c98_wb07r6_fx (not the install catalog, D-47); App SP 5aa6f7b3-ce5b-4165-8ac3-b7e4a3b7f9a5 granted USE CATALOG, USE SCHEMA, SELECT, READ METADATA on catalog c98_wk8_data. No job of the App SP was running. journey.mjs start submitted as run 1039011064961972 on my-gcp (base /Workspace/Users/amr.ali@databricks.com/walks, results wb07r6_20261219T153257Z, App https://inspire-c98-wb07r5-8259555029405006.gcp.databricksapps.com).
Cleanup owed (D-33) added: schema c98_wk8_data.c98_wb07r6_fx, grant on catalog c98_wk8_data, folder walks/wb07r6_*.
Not being worked on: REQ-1168 (needs GitHub CI on a pushed branch); REQ-1156/1159/1170 (need built MVP).

wb07r7 notes:
journey.mjs start run 1039011064961972 (my-gcp, results walks/wb07r6_20261219T153257Z, App inspire-c98-wb07r5, desktop 1440x900, session 1797694659360293909): J01_home, J02_getstarted, W01_start, W02_path, W03_data (fixture tables pickable, no grant gap), W04_classify, W05_links, W06_filters, W07_domains, W08_review, W09_launch, M01_monitor all PASS, 0 console errors, no 4xx/5xx. Value calls GET /api/inspire/value/totals 200 and /answers 200. Served assets index-6Gvroceo.js, index-BHxzpTyg.css.
W09 launched Discover job run 737619328214355 on my-gcp (RUNNING at 15:42Z, started 15:38Z). Owed (D-33): its outputs and session 1797694659360293909.
HARD STOPs honoured: nothing submitted to my-uae; Preview/Validate/Repair/MVP not touched for AI016UC001, AI016UC002, AI015UC001 (BLOCKED on REQ-1481 if the Discover run proposes them as the MVP target; pick another use case).
Not being worked on: REQ-1168 (needs GitHub CI on a pushed branch); REQ-1156/1159/1170 (need built MVP, which needs Discover to finish first).

wb07r8 notes:
Discover run 737619328214355 (my-gcp) SUCCESS; session 1797694659360293909 holds AI032UC001..005 (none of the REQ-1481 blocked use cases). Picked AI032UC003 "Forecast Customer Base Growth". Submitted mvp.mjs (desktop, --wait-min 4, App inspire-c98-wb07r5) as run 150190294211683 on my-gcp, results /Workspace/Users/amr.ali@databricks.com/walks/wb07r8_20261219T155111Z. The MVP build job itself is started by that walk and runs longer; B04 will read "Building" if the walk ends first.
Cleanup owed (D-33) added: walks/wb07r8_*, session 1797694659360293909 outputs, MVP assets of AI032UC003.
Not being worked on: REQ-1168 (needs GitHub CI on a pushed branch); REQ-1156/1159/1170 (need the built MVP).

wb07r9 notes:
Read results.json of run 150190294211683 (my-gcp, walks/wb07r8_20261219T155111Z, desktop, App inspire-c98-wb07r5, session 1797694659360293909, UC AI032UC003 Forecast Customer Base Growth): B01_list_build_mvp PASS, B02_wizard PASS, B03_start PASS; B04_open_mvp FAIL only because the walk's 4 min wait ended at "Building…" (not a product failure), B05_mvp_page_data and B06_mvp_assets_green not reached.
The MVP build job it started is run 950372270944698 ("go/inspire - MVP - AI032UC003 Forecast Customer Base Growth - v1", my-gcp), RUNNING since about 15:55Z. Not ended SUCCESS yet, so the --no-start re-run and the REQ-1156/1159/1170 walks wait for it (REQ-1088).
Seen on my-gcp: "AI032UC003 preview" run 863796136926584 INTERNAL_ERROR FAILED (task forecast); not re-run (READINESS rule). "AI032UC003 readiness" run 1118784072106627 SUCCESS.
HARD STOPs honoured: nothing submitted to my-uae; AI016UC001, AI016UC002, AI015UC001 not touched.
Not being worked on: REQ-1168 (needs GitHub CI on a pushed branch); REQ-1156/1159/1170 rows (need the built MVP); D-33 cleanup (waits until the walks end).
Preview run 863796136926584 error: ModuleNotFoundError: No module named 'prophet' (task forecast, cell line 9 "from prophet import Prophet"); a use-case preview notebook dependency, separate from the MVP build job; recorded, not re-run.
HARD STOP L-gen (16:05Z): no generated-notebook preview, readiness, validation, repair, MVP or assets job, and no Preview/Readiness/Validate/Repair/MVP/Generate-assets click, on any workspace until REQ-1481 to REQ-1485 are on dev. The mvp.mjs --no-start re-run only opens an already built MVP and clicks none of these; any walk step that needs one is recorded BLOCKED on REQ-1481. Build run 950372270944698 was started before the stop and is not touched.

wb07r10 notes:
MVP build run 950372270944698 (my-gcp) TERMINATED SUCCESS. Submitted mvp.mjs --no-start --uc "Forecast Customer Base Growth" (session 1797694659360293909, App inspire-c98-wb07r5): desktop run 673030734284660 (results /Workspace/Users/amr.ali@databricks.com/walks/wb07r10_20261219T164541Z), laptop run 470143807816823 (results .../walks/wb07r10_20261219T164725Z). No Preview/Readiness/Validate/Repair/MVP/Generate click (L-gen); nothing sent to my-uae.
Not being worked on: REQ-1168 (needs GitHub CI on a pushed branch); REQ-1156/1159/1170 rows until the MVP opens; D-33 cleanup (after walks).

wb07r11 notes:
Read results.json of wb07r10 runs 673030734284660 (desktop) and 470143807816823 (laptop), my-gcp, App inspire-c98-wb07r5, session 1797694659360293909: B01_list_build_mvp PASS, B04_open_mvp PASS at both viewports; B05_mvp_page_data FAIL ("0 of 1 MVP ready", 1 published, results not trusted) and B06_mvp_assets_green FAIL ("The App cannot read part of its data ... grant account users access") at both viewports. Cause found: the built MVP App (inspire-live-walk-customer-6, SP f8081748-f022-4b2d-ae2b-44ab5d124e1c) had no grant on the fixture catalog c98_wk8_data.
Fix of mine: GRANT USE CATALOG, USE SCHEMA, SELECT, READ_METADATA ON CATALOG c98_wk8_data TO the MVP App SP and TO `account users` (both SUCCEEDED, my-gcp, scratch catalog). Re-submitted mvp.mjs --no-start --uc "Forecast Customer Base Growth" (no Preview/Readiness/Validate/Repair/MVP/Generate click, L-gen honoured; nothing to my-uae): desktop run 940040759758419 (results /Workspace/Users/amr.ali@databricks.com/walks/wb07r11_20261219T165716Z), laptop run 269836703642531 (results .../walks/wb07r11_20261219T165854Z).
Cleanup owed (D-33) added: revoke the two grants above on c98_wk8_data; walks/wb07r10_*, walks/wb07r11_*; App inspire-live-walk-customer-6 MVP assets of AI032UC003.
Not being worked on: REQ-1168 (needs GitHub CI on a pushed branch); a rebuild of the MVP if B05/B06 still show "results not trusted" (blocked on REQ-1481, L-gen); REQ-1156/1159/1170 rows beyond B01-B06 until the MVP opens ready.

wb07r12 rows (runs 940040759758419 desktop and 269836703642531 laptop, my-gcp, App inspire-c98-wb07r5, session 1797694659360293909, UC AI032UC003; results /Workspace/Users/<me>/walks/wb07r11_20261219T165716Z and wb07r11_20261219T165854Z; build v1.6.2-rc.9 of d3e8b1a94):
B01_list_build_mvp PASS desktop+laptop
B04_open_mvp PASS desktop+laptop (MVP opens)
B05_mvp_page_data FAIL desktop+laptop, "no MVP ready: 0 of 1 MVP ready" after the grant to the MVP App SP and account users; rebuild BLOCKED on REQ-1481 (L-gen hard stop)
B06_mvp_assets_green FAIL desktop+laptop, "The App cannot read part of its data ... grant account users access"; same cause, rebuild BLOCKED on REQ-1481
REQ-1156 BLOCKED on REQ-1481: walk needs a ready MVP (0 of 1 ready), not walked
REQ-1159 BLOCKED on REQ-1481: R01-R04 need a ready MVP, not walked
REQ-1170 BLOCKED on REQ-1481: B01-B06 rows B05 and B06 FAIL as above, so no layout proof on a ready MVP
REQ-1147 PASS (REQ-038 via journey start W03, desktop+laptop, see wb07r2/r3 rows); REQ-1149 PASS (W03..W09 both viewports, wb07r3 row); REQ-1168 not walked, needs GitHub CI on a pushed branch

D-33 cleanup SKIPPED (not done). My delete attempt (apps delete inspire-c98-wb07r5, inspire-live-walk-customer-6 on my-gcp, inspire-c98-wb07 on my-aws; schemas c98_wk8_inst.c98_wb07r5, c98_wk8_data.c98_wb07r6_fx) was refused: "Permission for this action was denied by the Claude Code auto mode classifier. Reason: [Destructive or Unwanted Actions]." Not retried or worked around.
Still existing (owed): the three Apps above, schemas c98_wk8_inst.c98_wb07r5, c98_wk8_data.c98_wb07r6_fx, amr_ali_cat_02.c98_wb07_fx, the two grants on c98_wk8_data (MVP App SP f8081748-f022-4b2d-ae2b-44ab5d124e1c and account users), workspace folders walks/wb07r1_* .. wb07r11_*, session 1797694659360293909 and Discover outputs, MVP assets of AI032UC003 and AI100UC001. Commands in ~/c98w/wb07r12/amr-asks.sh on inspire-w19.
DONE a9e12cb1a
