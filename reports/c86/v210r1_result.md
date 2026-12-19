# v210 result (REQ-210)
Setup: branch scratch/c98_v210 from origin/dev 56d14ea0e; release v1.6.2-rc.9 dry-run built (leak scan 0 hits), scratch App inspire-c98-v210 on my-gcp, catalog c98_wk8_inst.
Note: the ledger row for REQ-210 (and reports/c86/g210_result.md) concerns the candidate-view leak and side-App "-v2"; it does not mention the Copy button or the permission-dialog statement box. The walk will cover the brief's gap (PermissionRequired.jsx copy and statement box) at both viewports and the row's own check.
Install: installer job run 689573409728059 on my-gcp submitted 14:16Z (upload of 6 objects done).
Created (to delete under D-33): scratch App inspire-c98-v210, workspace folder /Users/<me>/c98v210/v1.6.2-rc.9, schema inside c98_wk8_inst created by the installer.
Not worked on yet: the walk itself.
WAITING 689573409728059 my-gcp when the run is SUCCESS: open App inspire-c98-v210, check asset hash vs build, walk REQ-210 incl. permission-dialog Copy text and scrollable statement box at 1440x900 and 1280x800, shots in reports/c86/shots/REQ-210_<viewport>.png, then delete the App

## v210r1 (continuation)
Run 689573409728059 on my-gcp: INTERNAL_ERROR/FAILED. Root cause (installer task output, inspire_setup.py step_create_app_and_find_sp line 1473): "RuntimeError: Create failed: Failed to create app inspire-c98-v210. Workspace 8259555029405006 has reached the maximum limit of 100 apps." Infrastructure quota, not a product failure. No App was created, so there is nothing to delete for D-33 from that run.
Resubmit on another profile: my-aws also holds 100 apps (49 named inspire-c98-*), so the same limit applies. my-gcp holds 100 (58 inspire-c98-*). my-uae holds 99 (39 inspire-c98-*) but the v210 brief says never my-uae, so it was not used. my-adp is closed to new runs (Governor 18).
Freeing a slot means deleting another session's Apps; that is destructive and not mine to do, so it is left out (skipped step: delete stale inspire-c98-* Apps on my-gcp or my-aws, owner unverified).
REQ-210 BLOCKED no install possible, walk not run: Apps limit 100 reached on my-gcp and my-aws (run 689573409728059)
Not worked on: the REQ-210 walk (Copy text, scrollable statement box) at 1440x900 and 1280x800.
BLOCKED App quota: "Failed to create app inspire-c98-v210. Workspace 8259555029405006 has reached the maximum limit of 100 apps." on my-gcp; my-aws also at 100 apps; clearing needs deletion of Apps this session did not create
