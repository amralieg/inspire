# q1469ns (REQ-1469) result

Base: origin/dev d136a950c (no prior scratch/c98_q1469n branch existed). Static finding so far: the text "Settings: no step of this notebook reads <names>" is built by inspire_check_settings_read in app/agent/agent/app_shell/result_history.txt; it raises for trigger "here" (preview/readiness) when a declared run setting is not read by any notebook function. Per-class root causes still to confirm from live run output.

Install: dry-run v1.6.2-rc.7-dry built from d136a95 (leak scan 0 hits), installer run 580152459599530 on my-aws, scratch App inspire-c98-q1469ns, catalog amr_ali_cat, workspace folder c98q1469ns, settings ~/rcset_q1469ns.json, assets copied from another builder's assets_dir.

Cleanup owed (D-33): App inspire-c98-q1469ns, its jobs, and any schema created in amr_ali_cat.


## q1469nsr1 progress (continuation)
- Install: App inspire-c98-q1469ns RUNNING on my-aws (installer run SUCCESS); App SP client id 308d90a8-deac-4c39-a921-0fc3aad93e86.
- Failed readiness/preview runs read from the workspace (other Apps on the same build): 'Settings: no step reads <names>' (build gate, notebook execution=Here), InspireOutcomeMissing for VALUE_AT_STAKE_FORMULA (names value_at_stake itself / names no column / NULL column), and status 'readiness_only' (neither written nor stopped).
- Offline check of the repaired notebooks of two failed runs with inspire_unread_settings: UNREAD [] now, so the failures were first-build notebooks that a later repair fixed; root cause sits in what the first build emits, not in the runtime check.
- Failure classes of 42 failed readiness/preview/validation runs on my-aws (600 runs scanned): 29 'Settings: no step of this notebook reads <names>', 10 TABLE_OR_VIEW_NOT_FOUND, 4 VALUE_AT_STAKE_FORMULA, 3 UNRESOLVED_COLUMN (column `id`, from a walk passing group_by=id), 3 inspire_accepted shape, 2 KeyError, 2 inspire_write_result shape, 1 readiness_only status, 1 fmt_count negative, 1 companion table, 1 NULL stake column. INSUFFICIENT_PERMISSIONS: 0 found.
- Evidence so far: for the class-1 notebooks re-checked offline after their repair (3 of 3 re-exported), inspire_unread_settings returns [] , so the runtime check is not a false positive on the current notebook text; the failing first builds were replaced about 20 min later, and the same failing notebook was re-run unchanged 4+ times in between (identical parameters, 40 s apart). No code fix yet: the failing first-build source is gone, so a fix would be a guess.
- Fresh-install repro: grant to the App SP on the fixture catalog done; lifecycle walk submitted on App inspire-c98-q1469ns (my-aws), it runs discovery, build, readiness and preview and then uninstalls the App (D-33 cleanup).
- Not being worked on: UNRESOLVED_COLUMN and TABLE_OR_VIEW_NOT_FOUND classes (walk-induced inputs), no code change yet.
- Cleanup owed after the walk: scratch schema amr_ali_cat.c98q1469ns and the grant on the fixture catalog.


## q1469nsr2 progress (continuation)
- Walk run 525799834037052 (my-aws) failed at L02: discovery run 939478461981126 died with "UC Metadata is required when discovering use cases". Root cause: app/scripts/live_walk/lifecycle.mjs posted plain run params (tables, catalogs, inspire_database); the App reads numbered keys (01_uc_metadata, 02_inspire_database, 15_operation), so the run had no UC metadata. A walker bug, not the readiness/preview code; so no readiness or preview job ran on the fresh install yet.
- Fix: discoveryParams() in lifecyclePlan.mjs builds the numbered keys, lifecycle.mjs uses it (closing grep: no other plain-key /api/run caller in scripts/live_walk). Test: lifecyclePlan.test.mjs REQ-1469 case (fails before: export missing; 15/15 pass after). noCompanyNames 11/11 pass.
- Not being worked on: UNRESOLVED_COLUMN and TABLE_OR_VIEW_NOT_FOUND classes, class-1 generator fix (needs a failing first build to capture).

## q1469nsr3 progress (continuation)
- Walk run 603504613270991 (my-aws) failed at L02 with the App answering /api/run 202 launch_pending ("go/inspire is still starting your run"); the walker recorded that as a failure. Root cause: lifecycle.mjs did not follow the App's launch protocol (ask again with the same body; it joins the launch). Walker bug, not the readiness/preview code. L01 PASS (health, wizard skipped, asset hash).
- Fix: launchRun() in lifecyclePlan.mjs re-posts on launch_pending until run_id (bound 60 x 3 s); lifecycle.mjs L02 uses it (closing grep: lifecycle.mjs is the only walker caller of POST /api/run). Test: two REQ-1469 cases in lifecyclePlan.test.mjs (fail before: export missing; 17/17 pass after). noCompanyNames 11/11, notebook cmp ok, bundle leaves no diff. Lines: src +7/-2, tests +17/-0.
- Resubmitted the walk on my-aws against the same App (build BWby2VSo); run 731940550089386.
- Not being worked on: UNRESOLVED_COLUMN and TABLE_OR_VIEW_NOT_FOUND classes, class-1 generator fix (needs a failing first build to capture).
- Cleanup owed (D-33): App inspire-c98-q1469ns (the walk's L07 uninstalls it), schema amr_ali_cat.c98q1469ns, fixture grant.

## q1469nsr4 progress (continuation)
- Previous walk run 731940550089386 (my-aws) ended INTERNAL_ERROR:FAILED.
- Root cause of 731940550089386: infrastructure-free submission error, not product code. The walk was submitted with --app set to the App name instead of its URL, so L01 threw 'Failed to parse URL' and L02 to L07 were BLOCKED; no readiness or preview job ran. The App is still RUNNING (URL known).
- Resubmitted once with the real App URL on my-aws: run 540009741603670, results folder /Workspace/Users/amr.ali@databricks.com/walks/q1469nsr4_20261218T214323Z.
- Not being worked on: UNRESOLVED_COLUMN and TABLE_OR_VIEW_NOT_FOUND classes, class-1 generator fix (needs a failing first build to capture).
- Cleanup owed (D-33): App inspire-c98-q1469ns (L07 uninstalls it), schema amr_ali_cat.c98q1469ns, fixture grant.
## q1469nsr5 progress (continuation)
- Previous walk run 540009741603670 (my-aws): L01 PASS; L02 FAIL, /api/run 403 "The go/inspire App can't write to <walk folder>". Root cause: infrastructure, not product code; the App service principal had no CAN_MANAGE on the walk's output folder (the --base folder). L03 to L07 BLOCKED by it. No readiness or preview job ran.
- Fix (workspace step, no code change): created a dedicated base folder and granted the App SP CAN_MANAGE on it (walk subfolders inherit). Resubmitted once on my-aws with that base: run 136992975821339, results folder /Workspace/Users/amr.ali@databricks.com/walks/q1469ns_base/q1469nsr5_20261218T215239Z.
- Not being worked on: UNRESOLVED_COLUMN and TABLE_OR_VIEW_NOT_FOUND classes, class-1 generator fix (needs a failing first build to capture).
- Cleanup owed (D-33): App inspire-c98-q1469ns (L07 uninstalls it), schema amr_ali_cat.c98q1469ns, fixture grant, workspace folder walks/q1469ns_base.

## q1469nsr6 progress (continuation)
- Previous walk run 136992975821339 (my-aws): L01 PASS; L02 FAIL, /api/run 502 "go/inspire could not read the details of your tables as you" (metadataSnapshot.js reads information_schema with the signed-in person's token; the person here is the walk principal). Root cause: infrastructure fixture gap, not product code; the walk principal had no USE SCHEMA/SELECT on the fixture schema (only the App SP did), so the person-scoped read returned nothing readable. L03 to L07 BLOCKED. No readiness or preview job ran.
- Fix (workspace step, no code change): granted the walk principal USE_SCHEMA and SELECT on the fixture schema (README fixture rule). Resubmitted once on my-aws: run 778748853610944, results folder /Workspace/Users/amr.ali@databricks.com/walks/q1469ns_base/q1469nsr6_20261218T220023Z.
- Not being worked on: UNRESOLVED_COLUMN and TABLE_OR_VIEW_NOT_FOUND classes, class-1 generator fix (needs a failing first build to capture).
- Cleanup owed (D-33): App inspire-c98-q1469ns (L07 uninstalls it), schema amr_ali_cat.c98q1469ns, fixture grant (App SP on amr_ali_cat_02, walk principal on the fixture schema), workspace folder walks/q1469ns_base.

## q1469nsr7 progress (continuation)
- Previous walk run 778748853610944 (my-aws): L01 PASS; L02 FAIL again with the same /api/run 502 (snapshot message). The earlier fixture-grant diagnosis was wrong: the same information_schema SELECT on the fixture schema and a workspace write succeed here as the owner, and the 502 text is only raised when snapshotForLaunch fails (any error is caught and logged as 'metadata snapshot: ...'; the App log is not readable with a PAT profile: 'OAuth Token not supported for current auth type pat').
- Likely root cause (infrastructure, unproven until the run): the walk principal (a non-admin service principal) writes the snapshot into the run folder with its own token, and was not on the ACL of the walk base folder (only the App SP and the owner were).
- Fix (workspace step, no code change): granted that principal CAN_MANAGE on the base folder walks/q1469ns_base. Resubmitted once on my-aws: run 1023211231628815, results folder /Workspace/Users/amr.ali@databricks.com/walks/q1469ns_base/q1469nsr7_20261218T221059Z.
- Not being worked on: UNRESOLVED_COLUMN and TABLE_OR_VIEW_NOT_FOUND classes, class-1 generator fix (needs a failing first build to capture).
- Cleanup owed (D-33): App inspire-c98-q1469ns (L07 uninstalls it), schema amr_ali_cat.c98q1469ns, fixture grants (App SP and walk principal on the fixture schema, walk principal CAN_MANAGE on the base folder), folder walks/q1469ns_base.

## q1469nsr8 progress (continuation)
- Previous walk run 1023211231628815 (my-aws): L01 PASS, L02 PASS (the 502 is gone: the walk principal ACL fix worked), L03 FAIL "session has no use cases". The discovery launcher run SUCCESS, but the child run it started (job dbx_inspire_ai_lifecycle_check, App SP) FAILED in 74 s with ValueError "the readable-table list from your access check and the details of your tables, read as you, are missing; open the Data step again and Launch".
- Root cause (product, REQ-1469 family): main()'s launch gate copies only _NOTEBOOK_WIDGET_NAMES into the child run's parameters; the App's job-only params 20_readable_tables and 21_metadata_snapshot are not widget names, so the child never receives them and inspire_check_person_reads refuses. Every installed-App discovery run therefore produced no use cases.
- Fix: _JOB_ONLY_PARAM_NAMES in inspire_lib.py, forwarded by the gate loop (closing grep: the gate loop is the only reader of _NOTEBOOK_WIDGET_NAMES in main). Test: req593e_readable_tables_test.py new case (failed before: KeyError _JOB_ONLY_PARAM_NAMES; 4/4 pass after). Also pass: v120_modes_widgets, s01_person_reads (36 passed over the 3 files), noCompanyNames 11/11, notebook cmp ok, bundle leaves no diff. Lines: src +3/-1 (plus regenerated notebooks), tests +13/-0.
- Not being worked on: UNRESOLVED_COLUMN and TABLE_OR_VIEW_NOT_FOUND classes, class-1 generator fix.
- Next: build a dry-run release with this fix, reinstall on App inspire-c98-q1469ns, resubmit the walk.
- Build: dry-run release v1.6.2-rc.8 built from 4b10cdb7b (leak scan 0 hits); installing on App inspire-c98-q1469ns next, then the walk.
- Install of the fixed build (v1.6.2-rc.8 dry, from 4b10cdb7b) submitted: installer run 590460041882564 (my-aws). Next on SUCCESS: confirm no job of App SP 308d90a8 runs, resubmit walk: python3 app/scripts/live_walk/submit_walk.py --profile my-aws --app https://inspire-c98-q1469ns-7474654331476930.aws.databricksapps.com --base /Workspace/Users/amr.ali@databricks.com/walks/q1469ns_base lifecycle.mjs q1469nsr8 -- --tables amr_ali_cat_02.c98_c104w04_fx.customers,amr_ali_cat_02.c98_c104w04_fx.orders --database amr_ali_cat.c98q1469ns --warehouse 7c313dcbcd3119c1 --build <served asset hash>; then L03 must show use cases; list readiness/preview runs of SP 308d90a8, fix, clean up (D-33).
WAITING 590460041882564 my-aws when the installer run is SUCCESS resubmit the lifecycle walk (command in the line above), read results.json and walk.log
- q1469nsr9: App inspire-c98-q1469ns RUNNING on the rc.8 build, no active job of App SP 308d90a8; lifecycle walk resubmitted as run 164205909737269 (my-aws), results folder /Workspace/Users/amr.ali@databricks.com/walks/q1469ns_base/q1469nsr9_20261218T230604Z.

## q1469nsr10 progress (continuation)
- Run 164205909737269 (my-aws): L01 PASS, L02 PASS, L03 FAIL "no use cases". Cause (walker, not product): L02 waits for the launcher run only; the discovery child run (App SP 308d90a8) ran 18 min and ended SUCCESS after the walk had already checked L03 about 3 min in. L03 returned as soon as a session row existed and never waited for it to finish.
- Fix: lifecycle.mjs L03 now waits (45 min cap) for the session to finish before counting use cases. Lines: src +4/-2, tests 0 (live walker has no unit test; the walk is the test). Closing grep: L03 is the only reader of session finish state in lifecycle.mjs.
- Not being worked on: UNRESOLVED_COLUMN and TABLE_OR_VIEW_NOT_FOUND classes, class-1 generator fix.
- q1469nsr10: walk resubmitted with the fix as run 813568777489772 (my-aws), results folder /Workspace/Users/amr.ali@databricks.com/walks/q1469ns_base/q1469nsr10_20261219T001108Z; App SP 308d90a8 had no active job at submit.
WAITING 813568777489772 my-aws read results.json and walk.log in the results folder above; if L03 passes, list readiness and preview runs of App SP 308d90a8 (jobs list-runs), read each failed run output, fix generator root cause with a fail-first test; then clean up App inspire-c98-q1469ns, schema amr_ali_cat.c98q1469ns, fixture grants, folder walks/q1469ns_base (D-33), push DONE
