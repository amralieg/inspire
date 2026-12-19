# q592 result (REQ-592)

REQ-592 already on origin/dev: agent cache (c40_prompt_cache_test.py), backend figures (runPlans.js), cache line on Runs and Monitor (runPlanClient.js promptCacheText). Earlier live PASS: reports/c86/c104w48r2_result.md (my-gcp, build 01c6a9641, walk run 872583847481110, commit 0425d5be9). MonitorPage.jsx gating of the cache line changed since (sessionOpen), so the walk is repeated on current dev 11d51e68a.

Install: dry-run release v1.6.2-rc.8-dry from 11d51e68a, profile my-adp (my-aws is paused for walks), scratch App inspire-c98-q592, installer run 383848675795513 submitted 03:23Z.
D-33 cleanup list: App inspire-c98-q592; workspace folder /Users/<me>/c98-q592-install; schema created by installer in the scratch catalog.


## q592r1
Installer run 383848675795513 TERMINATED:SUCCESS (my-adp); App inspire-c98-q592 RUNNING, deployment SUCCEEDED, URL https://inspire-c98-q592-7405617889454112.12.azure.databricksapps.com, build v1.6.2-rc.8-dry from 11d51e68a.
Fixture: samples.bakehouse.sales_franchises, sales_suppliers. Grant of USE CATALOG/USE SCHEMA/SELECT/READ METADATA to the App SP on catalog samples was refused: "Principal 'Amr Ali' does not have MANAGE on Catalog 'samples'." If the Data step shows state=app for these tables, use a catalog the profile owns.
Run 625614179246440 (wrong App URL, my typo) cancelled. Discovery-start walk run 597495628535668 (my-adp) submitted; results folder /Workspace/Users/amr.ali@databricks.com/c98q592r1/q592r1_20261219T033834Z (meta.session in results.json).
D-33 cleanup list: App inspire-c98-q592; workspace folders /Users/<me>/c98-q592-install and c98q592r1; installer schema in vibe_scope_v514_live; discovery session rows.

WAITING 597495628535668 my-adp when the run is TERMINATED, read meta.session from results.json in the results folder, then run submit_walk.py --base /Workspace/Users/amr.ali@databricks.com/c98q592r1 walkc104w48.mjs q592r1w -- --row 592 --session <id> (needs discovery to have written ledger rows; if the discovery is still running wait), then D-33 cleanup

## q592r2
Walk submit 1 failed locally (--app needs the App URL, not the name); resubmitted with the URL. App inspire-c98-q592 RUNNING; no job of its service principal was running. Discovery session 1797651683277113915 (run 597495628535668). Walk run 362012879074121 (my-adp), results folder /Workspace/Users/amr.ali@databricks.com/c98q592r1/q592r1w_20261219T040249Z.
D-33 cleanup list still open: App inspire-c98-q592; workspace folders /Users/<me>/c98-q592-install, c98q592r1; installer schema in vibe_scope_v514_live; discovery session rows.

WAITING 362012879074121 my-adp when the run is TERMINATED, read results.json in q592r1w_20261219T040249Z, record the REQ-592 row PASS/FAIL (1440x900 and 1280x800, screenshots, console/4xx/5xx), commit and push, then D-33 cleanup (delete App inspire-c98-q592 and the folders above)
