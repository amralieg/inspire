# q1469ns (REQ-1469) result

Base: origin/dev d136a950c (no prior scratch/c98_q1469n branch existed). Static finding so far: the text "Settings: no step of this notebook reads <names>" is built by inspire_check_settings_read in app/agent/agent/app_shell/result_history.txt; it raises for trigger "here" (preview/readiness) when a declared run setting is not read by any notebook function. Per-class root causes still to confirm from live run output.

Install: dry-run v1.6.2-rc.7-dry built from d136a95 (leak scan 0 hits), installer run 580152459599530 on my-aws, scratch App inspire-c98-q1469ns, catalog amr_ali_cat, workspace folder c98q1469ns, settings ~/rcset_q1469ns.json, assets copied from another builder's assets_dir.

Cleanup owed (D-33): App inspire-c98-q1469ns, its jobs, and any schema created in amr_ali_cat.


## q1469nsr1 progress (continuation)
- Install: App inspire-c98-q1469ns RUNNING on my-aws (installer run SUCCESS); App SP client id 308d90a8-deac-4c39-a921-0fc3aad93e86.
- Failed readiness/preview runs read from the workspace (other Apps on the same build): 'Settings: no step reads <names>' (build gate, notebook execution=Here), InspireOutcomeMissing for VALUE_AT_STAKE_FORMULA (names value_at_stake itself / names no column / NULL column), and status 'readiness_only' (neither written nor stopped).
- Offline check of the repaired notebooks of two failed runs with inspire_unread_settings: UNREAD [] now, so the failures were first-build notebooks that a later repair fixed; root cause sits in what the first build emits, not in the runtime check.
