# v622r4sr1 result (carries v622..v622r4s lines) (REQ-622 live walk)
Build: origin/dev cbd61fded, dry-run release v1.6.2-rc.9 (scratch only). Scratch App inspire-c98-v622 on my-gcp, catalog c98_wk8_inst, workspace folder c98v622.
Installer run 439940429345959 submitted 13:12:21Z.
Created (D-33, to delete before DONE): App inspire-c98-v622, workspace folder /Users/<me>/c98v622, schema(s) the installer makes in c98_wk8_inst.
v622r1: run 439940429345959 (my-gcp) FAILED: "Create failed: Failed to create app inspire-c98-v622. Workspace 8259555029405006 has reached the maximum limit of 100 apps." (inspire_setup.py step_create_app_and_find_sp). Quota, not a product bug; my-gcp App create is blocked until apps are deleted. Resubmitted once on my-aws (99 apps there, one slot left).
Build: branch HEAD 7a2905b7b (dev cbd61fded), dry-run v1.6.2-rc.9, catalog amr_ali_cat, scratch App inspire-c98-v622r1, workspace folder c98v622r1, warehouse 7c313dcbcd3119c1. Settings ~/rcset_v622r1.json, work /home/amr.ali/c98w/v622r1/work (venv at work/venv).
Installer run 543919980285959 (my-aws) submitted 13:25:59Z.
D-33 to delete before DONE: App inspire-c98-v622r1 (my-aws), /Users/<me>/c98v622r1 folder, the schema the installer makes in amr_ali_cat.
REQ-622 BLOCKED-pending walk (not yet walked)
v622r2: run 543919980285959 (my-aws) FAILED: "Failed to create app inspire-c98-v622r1. Workspace 7474654331476930 has reached the maximum limit of 100 apps." (inspire_setup.py step_create_app_and_find_sp). Quota, not a product bug (my-aws 100 apps; my-uae 99; my-gcp 98 at 13:30Z). Resubmitted once on my-gcp.
Build: branch base 947d2837f (dev cbd61fded), dry-run v1.6.2-rc.9, catalog c98_wk8_inst, schema c98_v622r2_inst, scratch App inspire-c98-v622r2, folder c98v622r2, warehouse 2023d0a3a188bd24. Settings ~/rcset_v622r2.json, work /home/amr.ali/c98w/v622r2/work.
Installer run 889728433009712 (my-gcp) submitted 13:35:55Z.
D-33 to delete before DONE: App inspire-c98-v622r2 (my-gcp), workspace folder /Users/<me>/c98v622r2, schema c98_v622r2_inst in c98_wk8_inst.
REQ-622 BLOCKED-pending walk (not yet walked)
v622r3: run 889728433009712 (my-gcp) FAILED again: "Failed to create app inspire-c98-v622r2. Workspace 8259555029405006 has reached the maximum limit of 100 apps." (my-gcp 100 apps, my-aws 99). Quota, not a product bug. Resubmitted once on my-uae (98 apps; PROFILE rule: my-uae is light, my-adp banned).
Build: branch base d8b0bef35 (dev cbd61fded), dry-run v1.6.2-rc.9, catalog inspire_01 (my-uae), scratch App inspire-c98-v622r3, folder c98v622r3, warehouse 0ece1cdc84e98661. Settings ~/rcset_v622r3.json, work /home/amr.ali/c98w/v622r3/work (Arclet inspire-w12).
Installer run 11887295477713 (my-uae) submitted 13:48:41Z.
D-33 to delete before DONE: App inspire-c98-v622r3 (my-uae), workspace folder /Users/<me>/c98v622r3, the schema the installer makes in inspire_01.
REQ-622 BLOCKED-pending walk (not yet walked)
v622r4: installer run 11887295477713 (my-uae) SUCCESS; App inspire-c98-v622r3 RUNNING at https://inspire-c98-v622r3-3642885996758754.14.azure.databricksapps.com (service principal 7c8eb367-..., no active job of it at 13:56Z).
v622r4: added app/scripts/live_walk/walk622.mjs (REQ-622 row spec: demo Review > Generate Excel only > download > parse sheet XML: 15-20 columns, bold+filled header, column widths, frozen pane ySplit=1, autofilter spanning all columns; shots/REQ-622_<viewport>.png, .xlsx saved under files/). Walk run 281929757624281 (my-uae, serverless) submitted 13:57Z, results folder /Workspace/Users/amr.ali@databricks.com/walks/v622r4_20261219T135739Z.
D-33 to delete before DONE: App inspire-c98-v622r3 (my-uae), workspace folder c98v622r3, the schema the installer made in inspire_01, the walks results folder above, job run artifacts.
REQ-622 BLOCKED-pending walk (run 281929757624281 not yet finished)
v622r4s: walk run 281929757624281 (my-uae) still RUNNING at 14:03Z (5.5 min in); no new run submitted.
REQ-622 BLOCKED-pending walk (run 281929757624281 not yet finished)
v622r4sr1: walk run 281929757624281 (my-uae) FAILED (both task attempts, desktop and laptop): "locator.waitFor: Timeout 180000ms exceeded" waiting for the button "Download *.xlsx" after Generate; 0 console errors, 0 bad responses. Walker/diagnosis gap, not yet a product verdict: GenerateDocsPanel.jsx shows a Download button only when a file is done and the run has a folder (or bytes), and the walker never logged the per-file state. Screenshot at the end shows the Review page with the dialog closed. Walker now logs DOCSTATE (per-file states and dialog text) after "N files ready" and then waits 30s for the button (commit on this branch, walk622.mjs).
Resubmitted the walk once on my-uae, run 1063937799197882, results /Workspace/Users/amr.ali@databricks.com/walks/v622r4sr1_20261219T141849Z.
D-33 to delete before DONE: App inspire-c98-v622r3 (my-uae), workspace folder c98v622r3, the schema the installer made in inspire_01, results folders walks/v622r4_20261219T135739Z and walks/v622r4sr1_20261219T141849Z.
REQ-622 BLOCKED-pending walk (run 1063937799197882 not yet finished)
WAITING 1063937799197882 my-uae when the run is TERMINATED: export-dir walks/v622r4sr1_20261219T141849Z, read the DOCSTATE line in walk.log; if files are done with a Download button the xlsx is in files/, else root-cause why the xlsx Download button is missing (GenerateDocsPanel.jsx run.folder/bytes in the read-only demo) with a fail-first test; copy shots/REQ-622_*.png to reports/c86/shots/, write REQ-622 PASS|FAIL rows, then delete the App, folder, schema and both results folders
