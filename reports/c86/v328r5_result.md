# v328 result (REQ-328)

Install: origin/dev 56d14ea0e built as dry-run v1.6.2-rc.9 (leak scan 0 hits), installer run 900446690498994 on my-gcp into scratch App inspire-c98-v328 (catalog c98_wk8_inst, workspace folder /Users/amr.ali@databricks.com/c98v328/v1.6.2-rc.9).
Next: when the run is SUCCESS, walk the permission dialog (app/scripts/live_walk/walk300_408.mjs pattern: Copy clipboard text, scrollable [data-permission-box]) at 1440x900 and 1280x800 via submit_walk.py, shots to reports/c86/shots/REQ-328_<viewport>.png; then delete the App, jobs and folder (D-33).


Run 900446690498994 (my-gcp) FAILED: installer step_create_app_and_find_sp: "Failed to create app inspire-c98-v328. Workspace 8259555029405006 has reached the maximum limit of 100 apps." (infrastructure quota). my-aws also has 100 apps; my-adp barred; resubmitted once on my-uae (99 apps) as scratch App inspire-c98-v328r1, catalog vibe_airline_v509, folder /Users/amr.ali@databricks.com/c98v328r1/v1.6.2-rc.9, build v1.6.2-rc.9 from origin/dev 56d14ea0e.
Cleanup owed (D-33): delete App inspire-c98-v328r1 and its jobs on my-uae, workspace folder c98v328r1, and the schema the installer created in vibe_airline_v509.


Run 515046447478017 (my-uae) FAILED: installer step_create_app_and_find_sp: "Workspace 3642885996758754 has reached the maximum limit of 100 apps" (infrastructure quota; my-uae had 100 apps at that moment, now 99). Resubmitted once on my-uae as scratch App inspire-c98-v328r2, catalog vibe_airline_v509, folder /Users/amr.ali@databricks.com/c98v328r2/v1.6.2-rc.9, build v1.6.2-rc.9 (dry-run) from origin/dev 56d14ea0e, installer run 751014292120637.
Cleanup owed (D-33): App inspire-c98-v328r2 and its jobs on my-uae, folder c98v328r2, installer-created schema in vibe_airline_v509; v328r1's App never got created.

WAITING 751014292120637 my-uae check run result; if SUCCESS walk REQ-328 dialog (Copy clipboard text, scrollable [data-permission-box]) at 1440x900 and 1280x800 via submit_walk.py (--base /Workspace/..., '--' before walk args) on my-uae, then D-33 cleanup

Run 751014292120637 (my-uae) SUCCESS: App inspire-c98-v328r2 RUNNING (https://inspire-c98-v328r2-3642885996758754.14.azure.databricksapps.com, build v1.6.2-rc.9 from origin/dev 56d14ea0e). Walk walk300_408.mjs (Permission Required dialog: Copy clipboard text, scrollable [data-permission-box]) submitted on my-uae as run 179260504160926, results in /Workspace/Users/amr.ali@databricks.com/c98v328r2/walk/v328r3_20261219T144853Z, tables vibe_airline_v509.srcflight.{aircraft,leg,legaircraftassignment}, warehouse 0ece1cdc84e98661, both viewports in one run.
Cleanup owed (D-33): App inspire-c98-v328r2 on my-uae, folder c98v328r2 (incl. walk results), installer schema in vibe_airline_v509, jobs; v328r1's App never existed.

WAITING 179260504160926 my-uae read walk results from the RESULTS folder (shots to reports/c86/shots/REQ-328_<viewport>.png), record REQ-328 PASS|FAIL per viewport, then D-33 cleanup

Run 179260504160926 (my-uae) FAILED, walker/fixture cause, not infrastructure and not a product verdict: fixture schema vibe_airline_v509.srcflight is owned by a person, so the walk identity (inspire_test_nonadmin) got PERMISSION_DENIED (needs MANAGE) on the regrant and the REVOKEs (revokeProven false); the picker then showed no table pickable (pickableBefore [false,false,false]) and walk300_408.mjs timed out at locator.evaluate (20 s) in the tick step, for REQ-300 and REQ-408 at both viewports. Root cause is the fixture, no code change (README: the walk SP must own the fixture schema in hook mode).
Fix: new fixture schema inspire_walk_uae2.c98_v328r4_fx (3 tables aircraft, leg, legaircraftassignment, 5 rows each), schema owner set to the walk identity, App SP granted USE CATALOG on the catalog and USE SCHEMA, SELECT, READ METADATA on the schema. Resubmitted once on my-uae (same App inspire-c98-v328r2, build v1.6.2-rc.9): run 446066629812742, results /Workspace/Users/amr.ali@databricks.com/c98v328r2/walk/v328r4_20261219T150436Z.
Cleanup owed (D-33): App inspire-c98-v328r2 and its jobs on my-uae, folder c98v328r2 (incl. walk results), installer schema in vibe_airline_v509, fixture schema inspire_walk_uae2.c98_v328r4_fx, and the USE CATALOG grant on inspire_walk_uae2 to the App SP.

WAITING 446066629812742 my-uae read walk results from the RESULTS folder (shots to reports/c86/shots/REQ-328_<viewport>.png; the row is REQ-300 and REQ-408 for the dialog, record REQ-328 PASS|FAIL per viewport), then D-33 cleanup

Run 446066629812742 (my-uae) FAILED, fixture cause, not infrastructure and not a product verdict: the picker shows a checkbox only for a table both the walk identity and the App SP can read (CatalogGrid.jsx row.accessible). The walk identity owned the fixture schema but held no USE SCHEMA or SELECT on tables owned by another principal, so pickableBefore was [false,false,false] and locator.evaluate timed out at walk300_408.mjs:71 for REQ-300 and REQ-408 at both viewports. The App SP also held catalog-level SELECT, READ VOLUME and BROWSE, which would make the REVOKE unprovable.
Fix (grants only, no code change): GRANT USE SCHEMA, SELECT ON SCHEMA inspire_walk_uae2.c98_v328r4_fx to the walk identity; REVOKE SELECT, READ VOLUME, BROWSE ON CATALOG inspire_walk_uae2 from the App SP (USE CATALOG, USE SCHEMA, READ METADATA kept). Resubmitted once on my-uae (same App inspire-c98-v328r2, build v1.6.2-rc.9): run 446577708739908, results /Workspace/Users/amr.ali@databricks.com/c98v328r2/walk/v328r5_20261219T152151Z.
Cleanup owed (D-33): App inspire-c98-v328r2 and its jobs on my-uae, folder c98v328r2 (incl. walk results), installer schema in vibe_airline_v509, fixture schema inspire_walk_uae2.c98_v328r4_fx, USE CATALOG grant on inspire_walk_uae2 to the App SP.

WAITING 446577708739908 my-uae read walk results from the RESULTS folder (shots to reports/c86/shots/REQ-328_<viewport>.png; row is REQ-300 and REQ-408 for the dialog, record REQ-328 PASS|FAIL per viewport), then D-33 cleanup
