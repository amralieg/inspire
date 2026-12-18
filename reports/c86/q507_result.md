# q507 result (REQ-507, Value at Stake redesign)

Step 1: origin/dev (92c9a45ed) already carries REQ-507: 8-step value wizard (scope, filter, economics, macro data, story, approve), public macro sources, approved story in generated docs. Ledger state is OPEN/not live-walked, so the remaining proof is the live walk.
Local proof on dev: req507ValueScope, req507MacroRoutes, req507ValueProjection backend tests 28 pass, 0 fail (after npm ci in backend and frontend).
Install: v1.6.2-rc.7 dry-run build of dev 92c9a45ed, scratch App inspire-c98-q507 on my-gcp, installer run 290430045735785 SUCCESS (first run 227711453703009 failed: App compute still STARTING after 5 min, retried).
App URL: https://inspire-c98-q507-8259555029405006.gcp.databricksapps.com
Fixture: c98_wkmvp2_data.c98_q507 (orders, customers). Journey start walk run 612214878393633 on my-gcp launches discovery.
Created (to delete before DONE, D-33): App inspire-c98-q507, schema c98_wkmvp2_data.c98_q507, workspace folders c98q507 and c98q507walks, jobs/runs of the walks.

REQ-507 WAITING walk not yet done
WAITING 612214878393633 my-gcp when the journey start run ends, take the session id from its results.json, wait for discovery to finish, then run a Value-dialog walk (8 steps) at 1440x900 and 1280x800 and record PASS/FAIL per viewport
