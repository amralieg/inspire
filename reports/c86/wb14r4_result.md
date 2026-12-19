# wb14r3 result (continues wb14r1; walk proof for REQ-1392 1397 1400 1403 1406 1408)
Dev sha under test: cbd61fded022cd130e55436895c0ed87e1d3419d. Build: dry-run v1.6.2-rc.8.
wb14 run 383253319377073 (my-aws) FAILED: installer task, inspire_setup.py:1473 step_create_app_and_find_sp: "Workspace 7474654331476930 has reached the maximum limit of 100 apps." Infrastructure quota; resubmitted once on my-uae (98/100 apps; my-gcp also 98, my-adp barred).
New scratch: profile my-uae, App inspire-c98-wb14r1, catalog inspire_walk_uae2_noacc (has no _inspire schema; installer creates _inspire there), folder /Users/amr.ali@databricks.com/c98wb14r1, warehouse 0ece1cdc84e98661. Settings ~/rcset_wb14r1.json, venv ~/c98w/wb14r1/venv.
Row notes from wb14: 1392/1397/1400/1403 are coordinator status notes (no UI screen: NOT-WALKABLE); 1406 needs live walk (first use case on Monitoring board [data-live-use-case] under 1200 s, both viewports); 1408 reason text not UI-triggerable (unit test proof on file).
D-33 to delete: App inspire-c98-wb14r1, schema inspire_walk_uae2_noacc._inspire, folder c98wb14r1, installer runs.
wb14r1 run 350089052707859 (my-uae) FAILED: installer task, inspire_setup.py:1473 step_create_app_and_find_sp: "Workspace 3642885996758754 has reached the maximum limit of 100 apps." Infrastructure quota (same class as wb14 on my-aws). my-uae is at 100 apps; resubmitted once on my-aws (99 apps at submit).
New scratch (wb14r2): profile my-aws, App inspire-c98-wb14r2, catalog amr_ali_cat (installer creates its _inspire schema), folder /Users/amr.ali@databricks.com/c98wb14r2, warehouse 7c313dcbcd3119c1, release v1.6.2-rc.8 dry-run of dev cbd61fded (leak scan 0 hits). Settings ~/rcset_wb14r2.json, work ~/c98w/wb14r2.
D-33 to delete: App inspire-c98-wb14r2, schema amr_ali_cat._inspire (if the installer created it), folder c98wb14r2, installer runs. Nothing from the failed my-uae run was created (app create failed).
wb14r3: installer run 793388797206220 (my-aws) SUCCESS; App inspire-c98-wb14r2 RUNNING (deployment 01f1fbb21278198fb2d87f575e270915 SUCCEEDED, url https://inspire-c98-wb14r2-7474654331476930.aws.databricksapps.com, SP 2d7ae2a5-9482-4078-9903-b6cd3e01dffc). Dev sha under test cbd61fded.
Fixture: amr_ali_cat_02.c98_wb42_fx (customers, orders; pre-existing, not mine); granted App SP USE_SCHEMA/SELECT/READ_METADATA on the schema and USE_CATALOG on amr_ali_cat_02.
Walk: journey.mjs --phase start --ttfuc via submit_walk.py, run 178028650852280 (my-aws), results /Workspace/Users/amr.ali@databricks.com/walks_c98wb14r3/wb14r3_20261219T134903Z. Still to do: asset hash vs build, second viewport 1280x800 (this run is desktop 1440x900 only).
REQ-1392 BLOCKED NOT-WALKABLE coordinator status note, no UI screen (cbd61fded)
REQ-1397 BLOCKED NOT-WALKABLE coordinator status note, no UI screen (cbd61fded)
REQ-1400 BLOCKED NOT-WALKABLE coordinator status note, no UI screen (cbd61fded)
REQ-1403 BLOCKED NOT-WALKABLE coordinator status note, no UI screen (cbd61fded)
REQ-1408 BLOCKED reason text not UI-triggerable; unit-test proof on file in builder result
D-33 to delete after the walk: App inspire-c98-wb14r2, schema amr_ali_cat._inspire (if installer created it), folder c98wb14r2, walk folder /Workspace/Users/amr.ali@databricks.com/walks_c98wb14r3, SP grants above.
wb14r4: run 178028650852280 (my-aws) read via Haiku: 13 rows PASS, 0 console errors, 0 page errors, no 4xx/5xx (one aborted POST /api/run/check on W04, not an HTTP error). Served assets index-DCl4bUAC.js, index-BHxzpTyg.css, ImplementWizard-DhFHSPka.css all present in app/frontend/dist at dev cbd61fded: asset hash matches build.
REQ-1406 PASS 1440x900 first use case card ([data-live-use-case] count>0) on Monitoring board at 252.4 s (< 1200 s), App inspire-c98-wb14r2 on v1.6.2-rc.8 of cbd61fded, walk run 178028650852280 my-aws, results /Workspace/Users/amr.ali@databricks.com/walks_c98wb14r3/wb14r3_20261219T134903Z (shots W09_launch, M01_monitor); 1280x800 pending
