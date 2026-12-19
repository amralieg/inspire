# q592 result (REQ-592)

REQ-592 already on origin/dev: agent cache (c40_prompt_cache_test.py), backend figures (runPlans.js), cache line on Runs and Monitor (runPlanClient.js promptCacheText). Earlier live PASS: reports/c86/c104w48r2_result.md (my-gcp, build 01c6a9641, walk run 872583847481110, commit 0425d5be9). MonitorPage.jsx gating of the cache line changed since (sessionOpen), so the walk is repeated on current dev 11d51e68a.

Install: dry-run release v1.6.2-rc.8-dry from 11d51e68a, profile my-adp (my-aws is paused for walks), scratch App inspire-c98-q592, installer run 383848675795513 submitted 03:23Z.
D-33 cleanup list: App inspire-c98-q592; workspace folder /Users/<me>/c98-q592-install; schema created by installer in the scratch catalog.


## q592r1
Installer run 383848675795513 TERMINATED:SUCCESS (my-adp); App inspire-c98-q592 RUNNING, deployment SUCCEEDED, URL https://inspire-c98-q592-7405617889454112.12.azure.databricksapps.com, build v1.6.2-rc.8-dry from 11d51e68a.
Fixture: samples.bakehouse.sales_franchises, sales_suppliers. Grant of USE CATALOG/USE SCHEMA/SELECT/READ METADATA to the App SP on catalog samples was refused: "Principal 'Amr Ali' does not have MANAGE on Catalog 'samples'." If the Data step shows state=app for these tables, use a catalog the profile owns.
Run 625614179246440 (wrong App URL, my typo) cancelled. Discovery-start walk run 597495628535668 (my-adp) submitted; results folder /Workspace/Users/amr.ali@databricks.com/c98q592r1/q592r1_20261219T033834Z (meta.session in results.json).
D-33 cleanup list: App inspire-c98-q592; workspace folders /Users/<me>/c98-q592-install and c98q592r1; installer schema in vibe_scope_v514_live; discovery session rows.


## q592r2
Walk submit 1 failed locally (--app needs the App URL, not the name); resubmitted with the URL. App inspire-c98-q592 RUNNING; no job of its service principal was running. Discovery session 1797651683277113915 (run 597495628535668). Walk run 362012879074121 (my-adp), results folder /Workspace/Users/amr.ali@databricks.com/c98q592r1/q592r1w_20261219T040249Z.
D-33 cleanup list still open: App inspire-c98-q592; workspace folders /Users/<me>/c98-q592-install, c98q592r1; installer schema in vibe_scope_v514_live; discovery session rows.


## q592r3
REQ-592 PASS walk run 362012879074121 (my-adp), build v1.6.2-rc.8-dry from dev 11d51e68a, App https://inspire-c98-q592-7405617889454112.12.azure.databricksapps.com, discovery session 1797651683277113915. Monitor page of the finished session shows "Prompt cache: 77% cached · <$1 saved" at 1440x900 (REQ-592_desktop) and 1280x800 (REQ-592_laptop); console errors 0, page errors 0, 4xx/5xx 0, failed requests 0 on both. Screenshots in reports/c86/q592_shots/. Walk script app/scripts/live_walk/walkc104w48.mjs --row 592. Version label v1.6.2-rc.8 shown in the header matches the installed build.
D-33 cleanup done on my-adp: App inspire-c98-q592 deleted (get returns does not exist); workspace folders /Users/<me>/c98-q592-install, c98q592r1 and /Shared/inspire-ai/apps/inspire-c98-q592 deleted. Not dropped: schema vibe_scope_v514_live._inspire (shared installer schema used by other scratch Apps, not created for this run alone); discovery session rows live inside it. Not touched: other builders' folders.
DONE 165a86577
