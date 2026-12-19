# wb32r5 (continues wb32r4) walk proofs (REQ-415 REQ-423 REQ-432 REQ-433 REQ-435 REQ-437)
Build: dry-run release v1.6.2-rc.9 of origin/dev d3e8b1a94, scratch App inspire-c98-wb32 on my-aws, catalog schema c98_wb32_inst.
Notes: rows 415/423 have no screen (builders: test-level proof); 433 removed by REQ-523; 437 superseded by REQ-544. 432/435 need a run with use cases in the new App (fresh App has none): the next session must seed or reuse one before walking.
Setup learned: installer needs a venv with databricks-sdk (~/c98w/wb32/venv); assets must be the extracted tar (~/c98w/wb32/it/assets); settings ~/rcset_wb32.json.
wb32r1: installer run 587414938817414 (my-aws) SUCCESS; App inspire-c98-wb32 RUNNING (https://inspire-c98-wb32-7474654331476930.aws.databricksapps.com), active deployment SUCCEEDED.
wb32r1: first walk (walk432.mjs, assets deliberately empty, probe for a use-case session in the fresh App) submitted as run 374742994362005 on my-aws; results folder /Workspace/Users/amr.ali@databricks.com/walks/wb32r1_20261219T084251Z.
Rows so far: REQ-415 and REQ-423 have no screen (test-level proof by builders, on dev); REQ-433 removed by REQ-523; REQ-437 superseded by REQ-544; REQ-432 and REQ-435 need a session with use cases in the App.
Not worked on yet: seeding a session with use cases, walks 435/433/423, D-33 cleanup of App inspire-c98-wb32.
wb32r2: run 374742994362005 (walk432 on my-aws) FAILED, root cause: walk432.mjs needs --assets (the build's served index-*.js/css) and wb32r1 passed it empty, so rowwalk.mjs:55 threw "--assets required" before any screen; infrastructure was fine. The fresh App also has no session with use cases.
wb32r2: granted the App service principal read on the scratch fixture schema, then submitted journey.mjs --phase start (2 fixture tables) as run 843313485560845 on my-aws, results folder /Workspace/Users/amr.ali@databricks.com/walks/wb32r2_20261219T085120Z; it seeds the session.
Not worked on yet: walks 432/435 (need the session id and the served assets), 433/423, D-33 cleanup of App inspire-c98-wb32.
wb32r3: run 843313485560845 (journey start, my-aws) SUCCESS; session 1797670601132866158 seeded in App inspire-c98-wb32, served assets index-6Gvroceo.js,index-BHxzpTyg.css; its discovery run 339710995050254 (my-aws) was still RUNNING at 09:03Z, so the session has no use cases yet and walk432/walk435 cannot start.
Not worked on yet: walk432, walk435, D-33 cleanup of App inspire-c98-wb32 and schema c98_wb32_inst.
wb32r4: discovery run 339710995050254 (my-aws) SUCCESS; submitted walk432 on my-aws as run 412027395454619 (--assets index-6Gvroceo.js,index-BHxzpTyg.css --session 1797670601132866158), results folder /Workspace/Users/amr.ali@databricks.com/walks/wb32r4_20261219T091129Z.
Not worked on yet: walk435 (needs a use case title from the session), D-33 cleanup of App inspire-c98-wb32 and schema c98_wb32_inst.
wb32r5: walk432 run 412027395454619 (my-aws) TERMINATED SUCCESS, results wb32r4_20261219T091129Z.
REQ-432 PASS build v1.6.2-rc.9 (origin/dev d3e8b1a94) https://inspire-c98-wb32-7474654331476930.aws.databricksapps.com run 412027395454619 desktop 1440x900 and laptop 1280x800: card shows "AVOID RISK / $239K / Per year / REVIEWED", 0 console errors, 0 page errors, 0 bad responses, shots/REQ-432_desktop.png and shots/REQ-432_laptop.png in walks/wb32r4_20261219T091129Z
wb32r5: walk435 submitted as run 555372115264265 (my-aws) with --session 1797670601132866158 --uc "Segment Customers by Region", results folder /Workspace/Users/amr.ali@databricks.com/walks/wb32r5_20261219T092116Z.
Not worked on yet: D-33 cleanup of App inspire-c98-wb32 and schema c98_wb32_inst (after walk435 ends); REQ-415/423 test-level only, REQ-433 removed by REQ-523, REQ-437 superseded by REQ-544.
WAITING 555372115264265 my-aws when TERMINATED read walk435 results.json (rows REQ-435_desktop/laptop), record REQ-435 PASS/FAIL line, then D-33 cleanup (delete App inspire-c98-wb32, schema c98_wb32_inst, walks folders) and report DONE
