# v622r3 result (carries v622..v622r2 lines) (REQ-622 live walk)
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
WAITING 11887295477713 my-uae when the installer run is SUCCESS: get the App URL, check no job of its service principal runs, walk REQ-622 (Excel export: header style, widths, frozen panes, autofilter on every column, 15-20 columns) at 1440x900 and 1280x800, save shots to reports/c86/shots/REQ-622_<viewport>.png, download the .xlsx and open it, then delete the App, folder and schema
