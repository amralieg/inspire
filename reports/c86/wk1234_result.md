# wk1234 (REQ-1234 High, REQ-585 R9)
Build: origin/dev 600fef800 plus e8cf5ca3f (regenerated thin notebooks; dev's inspire_discover/inspire_generate pinned a stale inspire_lib.py sha256, so release.py build refused dev as-is). Tag stamped v1.6.2-rc.9, assets reused from an earlier scratch draft (agent lib unchanged).
Target: my-gcp, scratch App inspire-c98-wk1234 (host masked), install schema c98_wk1234_inst, fixture schema c98_wk1234_fx (4 tables, read granted to account users), stage schema c98_wk1234_stage.
Installer run 886811171695224 (serverless, offline from the staged release files) is submitted; no job of the App's service principal could be running (the App did not exist before this install).
Walk script: app/scripts/live_walk/walk1234.mjs (commit e84212f86), not yet run.

REQ-1234-1440x900 BLOCKED not yet walked: installer run 886811171695224 still running
REQ-1234-1280x800 BLOCKED not yet walked: installer run 886811171695224 still running
Cleanup (D-33) pending: App inspire-c98-wk1234, installer folder inspire-install-wk1234, schemas c98_wk1234_inst/_fx/_stage in slim4 and staged volume.

Run 886811171695224 FAILED: App compute still STARTING after the installer 5 min give-up (App is ACTIVE now). Re-submitted the same installer notebook as run 555479614926218 on my-gcp.
WAITING 555479614926218 when SUCCEEDED: confirm App inspire-c98-wk1234 is ACTIVE and the defaults endpoint reports setup skipped, then submit_walk.py --profile my-gcp --app <App URL> --base /Workspace/Users/amr.ali@databricks.com/walks walk1234.mjs wk1234 -- --tables slim4.c98_wk1234_fx.customers,slim4.c98_wk1234_fx.orders,slim4.c98_wk1234_fx.products,slim4.c98_wk1234_fx.order_items
