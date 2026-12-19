# v329r5 (continues v329r4; REQ-329 live walk), branch scratch/c98_v329r5 from scratch/c98_v329r4
Build: dry-run release v1.6.2-rc.9 from cd21e00f3 (leak scan 0 hits), assets via the internal pypi-proxy; release files in the builder's work folder (rebuild is 40s with ~/inspire_kit).
Install attempts: my-gcp run 46623819184497 FAILED, my-aws run 606131781126094 FAILED. Both: "Failed to create app inspire-c98-v329. Workspace has reached the maximum limit of 100 apps." (my-gcp 100/100; my-aws 99 at 14:49Z, 100 by 14:52Z, another builder took the slot).
Nothing was created, so no D-33 cleanup. Apps of other sessions are not mine to delete (destructive, skipped). my-uae and my-adp are excluded by the brief.
Walk script for the gap: app/scripts/live_walk/walk300_408.mjs (Permission Required dialog: Copy clipboard text, scrollable statement box); not yet run.
REQ-329 BLOCKED-ON-CAPACITY no App slot on my-gcp or my-aws; no row verdict yet
Next step: when an App slot is free (apps list < 100 on my-aws or my-gcp), run: INSPIRE_RC_SETTINGS=~/rcset_v329r1.json python3 ~/inspire_kit/drive_install.py repo v1.6.2-rc.9 inspire-c98-v329 (work folder ~/c98w/v329r1, rebuild with build_via_proxy + rc_release --dry-run if missing), then walk300_408.mjs at 1440x900 and 1280x800.
v329r1 run 606131781126094 (my-aws) root cause: infrastructure, "Workspace has reached the maximum limit of 100 apps" (my-aws apps list = 100 at 15:xxZ). Not a product failure.
v329r2: my-gcp apps list = 99, so retrying once on my-gcp (build+install by ~/inspire_kit, scratch App inspire-c98-v329r2, schema c98_v329r2_inst).
REQ-329 BLOCKED-ON-INSTALL build/install in progress on my-gcp; no row verdict yet
v329r3: v329r2 work folder was gone, so rebuilt on my-gcp from d5a170bf8 (assets via the internal pypi-proxy, rc_release --dry-run v1.6.2-rc.9, leak scan 0 hits). The earlier "UNKNOWN" state had no run id; root cause infrastructure (App-limit 100 on my-aws, no run started on my-gcp). my-gcp apps = 99 at 15:00Z, so one slot was free.
Install: scratch App inspire-c98-v329r3, catalog c98_wk8_inst, installer run 218053515853172 (my-gcp), submitted 15:08Z. drive_install.py left running in the background of work folder ~/c98w/v329r3/it (log it/install.log).
REQ-329 BLOCKED-ON-INSTALL installer run in progress; no row verdict yet
v329r4: run 218053515853172 (my-gcp) root cause, infrastructure: installer task failed "Failed to create app inspire-c98-v329r3. Workspace has reached the maximum limit of 100 apps." (my-gcp 100/100, my-aws 98). No product failure; no v329 App or schema was left behind.
v329r4: resubmitted once on my-aws: dry-run v1.6.2-rc.9 build from 2fb117782, leak scan 0 hits, scratch App inspire-c98-v329r4, catalog amr_ali_cat (schema of its own inside), installer run 735784772137299 submitted 15:18Z.
REQ-329 BLOCKED-ON-INSTALL installer run in progress on my-aws; no row verdict yet
v329r5: installer run 735784772137299 (my-aws) SUCCESS; App inspire-c98-v329r4 RUNNING at https://inspire-c98-v329r4-7474654331476930.aws.databricksapps.com (App SP 83b3bd89-f79a-46d7-8b0d-4ad2423fc2ac).
v329r5 fixture (D-33, delete before DONE): schema amr_ali_cat_02.c98_v329r5_fx (tables veg, fruit, grain); walk SP inspire_test_nonadmin has ALL PRIVILEGES, MANAGE on it; App SP catalog-level grants on amr_ali_cat_02 revoked (USE CATALOG only) and USE SCHEMA, SELECT, READ METADATA on the fixture schema only (the fixture fault that failed c104w33c1r1).
v329r5 walk submitted: run 1110655389597186 (my-aws), walk300_408.mjs hook mode, results folder /Workspace/Users/amr.ali@databricks.com/c98v329r5walks/v329r5_20261219T153407Z. Not yet read.
To delete per D-33 after the walk: App inspire-c98-v329r4, schema amr_ali_cat_02.c98_v329r5_fx (--force), the installer schema in amr_ali_cat, workspace folders c98v329r5walks and the App's folder.
WAITING 1110655389597186 my-aws read results.json and walk.log in the results folder with a Haiku subagent, record REQ-329 PASS/FAIL (Copy clipboard text, scrollable box; both viewports), copy shots to reports/c86/shots/REQ-329_<viewport>.png, then D-33 cleanup listed above
