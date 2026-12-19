REQ-470 FIXED-ON-DEV 357905845 origin/dev holds the REQ-470 fixes (3b9344b4e long names wrap in Your filters, blank-role sponsor blocks Get Started; journey tests ab4469991, 375a3e3b7, d972e3f91; regenerate 6d6f0da79, an ancestor of dev). No code change needed. Earlier live proof (q470r2, dd3cc15ab): W03_data and W06_filters PASS on my-uae at both viewports; Data Management Relationships and Strategy were NOT-RUN live.
INSTALL IN PROGRESS scratch App inspire-c98-q470f1 on my-uae, dry-run build v1.6.2-rc.7 from 357905845; adding a Strategy live walk row to journey.mjs.
INSTALL run 702732973140622 (my-uae, v1.6.2-rc.7 dry-run from 357905845) still RUNNING at 254s when q470f1r1 resumed; session ended earlier, state was UNKNOWN, not a failure.
INSTALL run 702732973140622 SUCCESS on my-uae (v1.6.2-rc.7 dry-run from 357905845), scratch App inspire-c98-q470f1 RUNNING, App SP had no active job.
FIXTURE schema wgen2_scratch.c98_q470f1_fx (4 tables), granted to the App SP and account users (to delete at the end, D-33).
WALK submitted run 228762175933262 my-uae (journey.mjs --phase start --strategy 1, W03_data, W06_filters, W08b_strategy); results folder /Workspace/Users/amr.ali@databricks.com/c98q470f1walks/q470f1r2_20261219T070332Z. Data Management row: journey.mjs has no such row yet, to be checked after this run.
WALK run 228762175933262 TERMINATED:SUCCESS my-uae, App https://inspire-c98-q470f1-3642885996758754.14.azure.databricksapps.com, build v1.6.2-rc.7 dry-run from 357905845, served assets index-DI01s6Qu.js index-BHxzpTyg.css ImplementWizard-DhFHSPka.css, desktop 1440x900 only (13 rows, 0 console errors, 0 page errors, 0 4xx/5xx), results folder /Workspace/Users/amr.ali@databricks.com/c98q470f1walks/q470f1r2_20261219T070332Z
W03_data PASS desktop 1440x900: Data step, Let me choose, ticked 4 fixture tables; shots/W03_data_desktop_light.png; run 228762175933262
W06_filters PASS desktop 1440x900: Filters step; shots/W06_filters_desktop_light.png; run 228762175933262
W08b_strategy PASS desktop 1440x900: Review > More settings > Goals > Strategy (optional): pillar with 70-char name, goal, KPI, key result; header says Set, Clear strategy empties it, no sideways scroll; shots/W08b_strategy_desktop_light.png; run 228762175933262
OTHER ROWS PASS desktop 1440x900: J01_home J02_getstarted W01_start W02_path W04_classify W05_links W07_domains W08_review W09_launch M01_monitor (Discover run 523630350724194 launched by W09)
NOT-RUN Data Management Relationships: journey.mjs has no such row
W03_data PASS laptop 1280x800: Data step; shots/W03_data_laptop_light.png; walk run (my-uae) results folder q470f1r3_20261219T071504Z, same App/build v1.6.2-rc.7 dry-run from 357905845, 0 console errors, 0 4xx/5xx; per-row JSON reports/c86/q470f1r3s_laptop_results.json
W06_filters PASS laptop 1280x800: Filters step; shots/W06_filters_laptop_light.png; same run
W08b_strategy PASS laptop 1280x800: Review > Strategy; shots/W08b_strategy_laptop_light.png; same run
OTHER ROWS PASS laptop 1280x800: J01_home J02_getstarted W01_start W02_path W04_classify W05_links W07_domains W08_review
REQ-470 PASS both viewports (1440x900 and 1280x800) for W03_data, W06_filters, W08b_strategy; fixes already on origin/dev (see FIXED-ON-DEV line). Data Management Relationships remains NOT-RUN (journey.mjs has no such row; not added, no code change in this task).
CLEANUP (D-33): App inspire-c98-q470f1 deleted (get returns does-not-exist), schema wgen2_scratch.c98_q470f1_fx deleted (does not exist), walk folders q470f1r2_20261219T070332Z, q470f1r3_20261219T071350Z, q470f1r3_20261219T071504Z deleted; Discover run 523630350724194 TERMINATED:SUCCESS. No refused deletes. Left alone: yreq470_20261219T073219Z (another builder's).
DONE 641a942e9
