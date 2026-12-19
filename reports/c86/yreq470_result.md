REQ-470 FIXED-ON-DEV 3814bbfd0 origin/dev holds the REQ-470 fixes (3b9344b4e long names wrap in Your filters, blank-role sponsor blocks Get Started; journey tests ab4469991, 375a3e3b7, d972e3f91; regenerate 6d6f0da79). No code change needed.
W03_data PASS desktop 1440x900 run 228762175933262 my-uae (build v1.6.2-rc.7 from 357905845, scratch App inspire-c98-q470f1; carried from q470f1r3 41ebbc436)
W06_filters PASS desktop 1440x900 run 228762175933262 (same)
W08b_strategy PASS desktop 1440x900 run 228762175933262 (same)
W05_links PASS desktop 1440x900 run 228762175933262 (Data Management relationships step; no separate journey row exists)
OPEN laptop 1280x800: walk run 715550942971140 my-uae (journey.mjs --phase start --strategy 1 --vp laptop) on the same App; results folder /Workspace/Users/amr.ali@databricks.com/c98q470f1walks/yreq470_20261219T073219Z
CLEANUP OWED (D-33): scratch App inspire-c98-q470f1 (my-uae), schema wgen2_scratch.c98_q470f1_fx, any Discover run launched by W09; delete after the laptop walk is read.
Code lines added/removed this branch: src 0/0, tests 0/0 (journey.mjs W08b row from q470f1r3: +21/-0).
WAITING 715550942971140 my-uae read results.json from the results folder, record laptop rows W03_data W05_links W06_filters W08b_strategy PASS/FAIL with shots, then D-33 cleanup, then DONE
