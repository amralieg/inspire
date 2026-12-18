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
WAITING 603504613270991 my-aws read results.json and walk.log in /Workspace/Users/amr.ali@databricks.com/walks/q1469nsr2_20261218T211948Z; if L02 passes, list readiness and preview runs of App SP 308d90a8 (jobs list-runs), read each failed run output, fix generator root cause with a fail-first test; then clean up App inspire-c98-q1469ns, schema amr_ali_cat.c98q1469ns, fixture grant (D-33), push DONE
