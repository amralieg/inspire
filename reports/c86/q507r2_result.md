# q507r1 result (continues q507) (REQ-507, Value at Stake redesign)

Step 1: origin/dev (92c9a45ed) already carries REQ-507: 8-step value wizard (scope, filter, economics, macro data, story, approve), public macro sources, approved story in generated docs. Ledger state is OPEN/not live-walked, so the remaining proof is the live walk.
Local proof on dev: req507ValueScope, req507MacroRoutes, req507ValueProjection backend tests 28 pass, 0 fail (after npm ci in backend and frontend).
Install: v1.6.2-rc.7 dry-run build of dev 92c9a45ed, scratch App inspire-c98-q507 on my-gcp, installer run 290430045735785 SUCCESS (first run 227711453703009 failed: App compute still STARTING after 5 min, retried).
App URL: https://inspire-c98-q507-8259555029405006.gcp.databricksapps.com
Fixture: c98_wkmvp2_data.c98_q507 (orders, customers). Journey start walk run 612214878393633 on my-gcp launches discovery.
Created (to delete before DONE, D-33): App inspire-c98-q507, schema c98_wkmvp2_data.c98_q507, workspace folders c98q507 and c98q507walks, jobs/runs of the walks.

REQ-507 WAITING walk not yet done

q507r1: journey start run 612214878393633 SUCCESS (my-gcp): session 1797604078604350885, Discover run 863990700622314 (still RUNNING at 5 min). Walk script app/scripts/live_walk/walk507.mjs written (read only, 8 steps, both viewports, never presses Accept and save; node --check ok).
REQ-507 WAITING walk not yet done
WAITING 863990700622314 my-gcp when the Discover run ends: cd app/scripts/live_walk; python3 submit_walk.py --profile my-gcp --app https://inspire-c98-q507-8259555029405006.gcp.databricksapps.com --base /Workspace/Users/amr.ali@databricks.com/c98q507walks walk507.mjs q507r1 -- --session 1797604078604350885 ; wait with wait.sh, export results, record PASS/FAIL per viewport, then D-33 cleanup of App inspire-c98-q507, schema c98_wkmvp2_data.c98_q507, folders c98q507 and c98q507walks (via owned_cleanup.py), and the jobs
q507r2: Discover run 863990700622314 SUCCESS (my-gcp). Walk submitted: run 406050779068319 (my-gcp), results /Workspace/Users/amr.ali@databricks.com/c98q507walks/q507r2_20261218T144645Z
WAITING 406050779068319 my-gcp when the walk run ends: databricks workspace export results from the RESULTS folder above, record PASS/FAIL per viewport, then D-33 cleanup of App inspire-c98-q507, schema c98_wkmvp2_data.c98_q507, folders c98q507 and c98q507walks (owned_cleanup.py), and the jobs
