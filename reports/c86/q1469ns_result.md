# q1469ns (REQ-1469) result

Base: origin/dev d136a950c (no prior scratch/c98_q1469n branch existed). Static finding so far: the text "Settings: no step of this notebook reads <names>" is built by inspire_check_settings_read in app/agent/agent/app_shell/result_history.txt; it raises for trigger "here" (preview/readiness) when a declared run setting is not read by any notebook function. Per-class root causes still to confirm from live run output.

Install: dry-run v1.6.2-rc.7-dry built from d136a95 (leak scan 0 hits), installer run 580152459599530 on my-aws, scratch App inspire-c98-q1469ns, catalog amr_ali_cat, workspace folder c98q1469ns, settings ~/rcset_q1469ns.json, assets copied from another builder's assets_dir.

Cleanup owed (D-33): App inspire-c98-q1469ns, its jobs, and any schema created in amr_ali_cat.

WAITING 580152459599530 my-aws when the installer run is SUCCESS: find the App URL and its service principal, confirm the setup wizard is skipped, trigger readiness and preview from the App, read the failed runs' output, then fix and test
