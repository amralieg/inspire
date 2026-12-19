# v1254r5 result (copied from r4) (REQ-1254)

Build: origin/dev 56d14ea0e, dry-run release v1.6.2-rc.9 (0 leak hits), built on a worker with the kit, installed to scratch App inspire-c98-v1254 on my-gcp (catalog c98_wk8_inst, workspace folder c98v1254).
Installer job submitted: run 230879632920394. The install driver (drive_install.py, state in ~/c98w/v1254/work/state.json) was left running; next session: confirm the run result, then walk the permission dialog (Copy clipboard text, scrollable statement box, PermissionRequired.jsx data-permission-box / data-permission-statements) at 1440x900 and 1280x800, screenshots to reports/c86/shots/REQ-1254_<viewport>.png.
Prior builders (g1254, h1254, xreq1254) recorded NOT-WALKABLE because the ledger row is an operator-script note; this brief names the dialog gap, so it is walked.
D-33 to clean up at the end: App inspire-c98-v1254, installer job runs, schema(s) created in c98_wk8_inst by the install.


## v1254r1 (continuation)
Run 230879632920394 (my-gcp) FAILED: root cause is infrastructure, "Workspace 8259555029405006 has reached the maximum limit of 100 apps" (step_create_app_and_find_sp). my-gcp and my-aws both list 100 apps; my-uae lists 97. Deleting apps this session does not own is destructive and was skipped.
Resubmitted once on my-uae (light, per the PROFILE note; catalog inspire_01, warehouse 0ece1cdc84e98661): same dry-run release v1.6.2-rc.9 built from 56d14ea0e (0 leak hits), installer run 142432019987546, scratch App inspire-c98-v1254, workspace folder c98v1254r1. Settings /home/amr.ali/rcset_v1254r1.json, release in ~/c98w/v1254r1/it/work/v1.6.2-rc.9/release, venv ~/c98w/v1254r1/it/venv (databricks-sdk).
D-33 to clean up at the end: App inspire-c98-v1254 (my-uae), installer job runs, schema(s) created in inspire_01 by the install, workspace folder /Users/amr.ali@databricks.com/c98v1254r1.

## v1254r2 (continuation)
Run 142432019987546 (my-uae) FAILED: infrastructure again, task output "Create failed: Failed to create app inspire-c98-v1254. Workspace has reached the maximum limit of 100 apps" (step_create_app_and_find_sp). App counts now: my-uae 99, my-gcp 100, my-aws 100, my-adp 50 (no new runs on my-adp by the Governor 18 rule). Deleting Apps this session does not own is destructive and was skipped. my-uae has one free slot, so resubmitted once there.
Rebuilt the dry-run release v1.6.2-rc.9 from this branch (origin/dev 56d14ea0e, 0 leak hits), settings ~/rcset_v1254r2.json (catalog inspire_01, warehouse 0ece1cdc84e98661, scratch App inspire-c98-v1254r2, folder c98v1254r2), venv ~/c98w/v1254r2/it/venv. Installer run 629668066419757 submitted 14:37:59Z.
Walk plan: scripts/live_walk/walk300_408.mjs already clicks Copy in the permission dialog, reads the clipboard (only GRANT lines, no prose) and checks the scrollable box (data-permission-box overflow); run it through submit_walk.py (--base /Workspace/..., '--' before the script args) at desktop 1440x900 and laptop 1280x800, then copy its REQ-300 shots to reports/c86/shots/REQ-1254_<viewport>.png. It needs 3 tables the walk identity can read, in one schema of a writable catalog on my-uae, plus --revoke-app-sp <App SP client id> --warehouse 0ece1cdc84e98661.
D-33 to clean up at the end: App inspire-c98-v1254r2 (my-uae), installer job runs, schema(s) in inspire_01 from the install and the walk fixture tables, workspace folder /Users/amr.ali@databricks.com/c98v1254r2.


## v1254r3 (continuation)
Installer run 629668066419757 (my-uae) SUCCESS (task run 307457673332806). App inspire-c98-v1254r2 RUNNING at https://inspire-c98-v1254r2-3642885996758754.14.azure.databricksapps.com, App SP e427d754-7f9d-47c4-9bac-398f80863702, deployment 01f1fbba61fa130fa11c5c005d49465b.
Fixture: schema inspire_01.c98_v1254r3_fx with tables t1,t2,t3; App SP granted USE CATALOG inspire_01 and USE SCHEMA, SELECT on the schema.
Walk walk300_408 (both viewports, Copy clipboard text + scrollable box) submitted via submit_walk.py on my-uae: run 221408901430467, results folder /Workspace/Users/amr.ali@databricks.com/c98v1254r3/v1254r3_20261219T144851Z.
D-33 cleanup still to do: App inspire-c98-v1254r2 (my-uae), schema inspire_01.c98_v1254r3_fx (CASCADE) and the install schema(s) in inspire_01, installer job runs, workspace folders c98v1254r2 and c98v1254r3.


## v1254r4 (continuation)
Run 221408901430467 (my-uae) FAILED: not infrastructure, the walk ran and returned red (walk300_408.mjs rc=1): REQ-300 and REQ-408 "locator.evaluate: Timeout 20000ms exceeded" at desktop and laptop. Root cause in FACTS: the walk identity (SP inspire_test_nonadmin) did not own the fixture schema, so the hook's own GRANT/REVOKE failed "PERMISSION_DENIED: Principal 'inspire_test_nonadmin' does not have MANAGE on Schema inspire_01.c98_v1254r3_fx" (revokeProven false). The walk header already states "the walk SP must own the fixture"; this was a fixture setup gap of the builder, not a product defect.
Fix (fixture, no code change): as workspace admin granted the walk SP (application id 7332c15d-aa7c-4a22-b18f-86b3d7e1f16f) USE CATALOG on inspire_01 and ALL PRIVILEGES, MANAGE on schema inspire_01.c98_v1254r3_fx.
Re-submitted walk300_408 (hook mode, App SP e427d754-..., warehouse 0ece1cdc84e98661) on my-uae against App inspire-c98-v1254r2: run 446988128329723, results folder /Workspace/Users/amr.ali@databricks.com/c98v1254r4/v1254r4_20261219T150356Z.
D-33 cleanup still to do: App inspire-c98-v1254r2 (my-uae), schema inspire_01.c98_v1254r3_fx (CASCADE), install schema(s) in inspire_01, installer job runs, workspace folders c98v1254r2, c98v1254r3, c98v1254r4.



## v1254r5 (continuation)
Run 446988128329723 (my-uae) is not INTERNAL_ERROR for infrastructure: the walk ran to the end and returned rc=1 because REQ-408 rows were red (task "walk"). Results read from the run's results folder (walk.log, results.json, shots). Build: dry-run release v1.6.2-rc.9 from origin/dev 56d14ea0e, assets index-DCl4bUAC.js, App inspire-c98-v1254r2 on my-uae, 2 of 3 fixture tables ticked, App SP revoked by the walk hook (revokeProven true), Permission Required dialog opened, Copy clicked, clipboard read, Request access pressed.

REQ-1254 PASS desktop 1440x900 (run 446988128329723, my-uae, rc.9/56d14ea0e: dialog open; Copy clipboard text = 8 lines, only GRANT statements, no prose, plain text; statement box overflowY auto, scrollHeight 468 > clientHeight 224, so it scrolls; revokeProven true; only console/network entry is the expected 403 POST /api/run/check that opens the dialog; shot reports/c86/shots/REQ-1254_desktop.png)
REQ-1254 PASS laptop 1280x800 (same run and checks, copied 8 GRANT lines, box scrollH 468 > clientH 224; shot reports/c86/shots/REQ-1254_laptop.png viewed: dialog, scrollable statement box and Copy button visible)
REQ-408 FAIL desktop and laptop (same run): Request access pressed and sent, but the POST body lists 4 links (catalog, schema, and two TABLE urls) and the walk requires tableUrls === 0 (walk300_408.mjs:123). Repro: pick 2 of 3 tables the App SP cannot read, open Permission Required, press Request access. First files to look at: app/backend/lib/accessRequest.js (links builder) and app/scripts/live_walk/walk300_408.mjs:115-123 (walker expectation). Outside REQ-1254 scope; not fixed here.

D-33 cleanup done on my-uae: App inspire-c98-v1254r2 deleted (get returns "does not exist or is deleted"), fixture schema inspire_01.c98_v1254r3_fx deleted (no v1254 schema left), workspace folders c98v1254r1 to c98v1254r4 deleted (c98v1254 never existed). The install created no schema of its own. Installer and walk job runs are finished SUBMIT_RUNs and were left as history. Skipped: nothing refused.
DONE b813619f5
