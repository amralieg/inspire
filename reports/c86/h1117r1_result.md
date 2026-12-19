h1117 (REQ-1117, Build MVP wizard "Permission Required"). Continued from wb05r5 (branch scratch/c98_wb05r5, build d3e8b1a94, App inspire-c98-wb05 on my-uae, owned by that lane; cleanup of that App stays with it).
Step 1: origin/dev (dc1836acb) already carries the fix: ledger row says not a code bug, walk setup must grant the App principal READ METADATA; grant plan test landed (603d20ceb, 0f84dce40, REQ-1116). No product code change needed.
wb05r5 MVP walk run 785142466586008 (SUCCESS job, rows): B01 PASS; B02 wizard no longer stops at the source "Permission Required" (REQ-1117 symptom gone) but fails later: 403 POST /api/inspire/implement/create-schema "Principal inspire_test_nonadmin does not have CREATE SCHEMA on Catalog inspire_01" (walk identity 7332c15d-aa7c-4a22-b18f-86b3d7e1f16f). B03..B06 FAIL as a consequence.
Cause: walk fixture gap (same class as READ METADATA), not product. Fix on my-uae: GRANT CREATE SCHEMA, USE SCHEMA ON CATALOG inspire_01 TO 7332c15d (statement SUCCEEDED).
Resubmitted MVP walk on my-uae, run 640961869138512, results folder /Workspace/Users/amr.ali@databricks.com/walks_h1117/h1117mvp_20261219T102518Z (session 1797671867261702510, App inspire-c98-wb05). Desktop 1440x900 only; 1280x800 not run by mvp.mjs.
Cleanup owed (D-33): walks_h1117 folder (mine); App/schema/installer of wb05 belong to wb05r5.
Continuation h1117r1: run 640961869138512 on my-uae TERMINATED:SUCCESS; results.json exported to reports/c86/h1117r1_walk_results.json (App inspire-c98-wb05, build d3e8b1a94, desktop 1440x900 light; 1280x800 not run by mvp.mjs).
REQ-1117 PASS df36e2aa0 B02_wizard reaches Build it Now with no 403, 0 console errors, no 4xx/5xx (badResponses empty), after the walk-fixture grant CREATE SCHEMA/USE SCHEMA on the scratch catalog to the walk identity; no product change needed (origin/dev dc1836acb already carries the fix, REQ-1116 grant plan test)
B01_list_build_mvp PASS run 640961869138512, Build MVP button on review list
B02_wizard PASS run 640961869138512, wizard stepped through (Catch Unusual Order Amounts), no 403
B03_start PASS run 640961869138512, Start Use Case MVP with Genie clicked
B04_open_mvp FAIL run 640961869138512, MVP cell still "Building..." after 1560 s (separate from REQ-1117; MVP build duration/stall, not investigated here)
B05_mvp_page_data FAIL run 640961869138512, consequence of B04 (Open MVP never offered)
B06_mvp_assets_green FAIL run 640961869138512, consequence of B04
Cleanup D-33: walks_h1117 workspace folder on my-uae deleted (mine); App/schema/installer of wb05 belong to wb05r5, not touched.
DONE 4fa81cc14
