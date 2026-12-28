# wb26r4 result (continues wb26r3)


Build under walk: origin/dev d3e8b1a94487a7c084ab7a1d4124d9da25f9fdbc, dry-run release v1.6.2-rc.9 (leak scan 0 hits, nothing published), scratch App inspire-c98-wb26 on my-gcp.
Setup notes for the continuing session: wheels via build_via_proxy.py, rc_release.py run with app_dir and agent_dir both the repo root (not app/), tag must be vN.N.N-rc.N (v1.6.2-rc.9); drive_install.py needs a Python with databricks-sdk (a venv), and work/<tag> must point at the dry-run output folder. Builder results read: 589, 593, 593b are umbrella/superseded rows (builders ended DUPLICATE, no own acceptance check); 593d, 594i, 595b carry live acceptance checks.

Rows not yet walked (install running): installer run 329587984633282 on my-gcp.


wb26r1 notes: run 329587984633282 (my-gcp) FAILED with INTERNAL_ERROR; root cause (task output): RuntimeError 'Failed to create app inspire-c98-wb26. Workspace has reached the maximum limit of 100 apps.' at inspire_setup.py:1473 step_create_app_and_find_sp. Infrastructure quota, not a product failure. Resubmitted once on my-aws (scratch App inspire-c98-wb26r1, same dry-run v1.6.2-rc.9 of origin/dev d3e8b1a94).
Rows REQ-589, REQ-593, REQ-593b: umbrella/superseded (builders ended DUPLICATE, no own acceptance check); not walkable on their own.


wb26r2 notes: run 558110460089393 (my-aws) FAILED with INTERNAL_ERROR; root cause (task 412731715148300 output): RuntimeError 'Failed to create app inspire-c98-wb26r1. Workspace has reached the maximum limit of 100 apps.' (same infrastructure quota as the my-gcp run; my-gcp has 100 apps, my-aws 98). Not a product failure. Rebuilding dry-run v1.6.2-rc.9 and installing once on my-uae (80 apps), scratch App inspire-c98-wb26r2.
wb26r2: installer resubmitted once on my-uae (my-gcp 100 apps, my-aws 98 apps; dry-run v1.6.2-rc.9 of d3e8b1a, scratch App inspire-c98-wb26r2, catalog inspire_walk_uae2, folder /Users/amr.ali@databricks.com/c98wb26r2). Serverless CI hold respected: no node suite submitted. D-33 cleanup pending: App inspire-c98-wb26r2, workspace folder c98wb26r2, schema from the install, job runs.


wb26r3 notes: installer run 328320746413069 (my-uae) SUCCESS; App inspire-c98-wb26r2 RUNNING at https://inspire-c98-wb26r2-3642885996758754.14.azure.databricksapps.com (dry-run v1.6.2-rc.9 of origin/dev d3e8b1a94); no job of its service principal (34022c19-a538-4a3f-8da8-7bb63560c109) running before the walk. Granted that SP USE CATALOG on the install catalog and USE SCHEMA, SELECT, READ METADATA on fixture schema c93_walk1233e_fx (walk identity already had SELECT, USE_SCHEMA). Submitted journey.mjs --phase start (wizard to Discover launch, REQ-593d discover as person) as serverless run 593886849232738 on my-uae, results folder /Workspace/Users/amr.ali@databricks.com/c98wb26r2/wb26r3_20261219T090050Z. REQ-594i and REQ-595b need a finished discovery and an MVP build (next sessions, after the discovery session id is read from this run's results.json). REQ-589, REQ-593, REQ-593b stay umbrella/superseded. D-33 pending: App inspire-c98-wb26r2, folder c98wb26r2, schema from the install.



wb26r4 notes: serverless run 593886849232738 (my-uae, journey.mjs --phase start, 1440x900) TERMINATED SUCCESS; results folder /Workspace/Users/<user>/c98wb26r2/wb26r3_20261219T090050Z. 12 rows J01_home, J02_getstarted, W01..W09, M01_monitor all PASS, 0 console errors, 0 page errors, no 4xx/5xx, assets index-6Gvroceo.js / index-BHxzpTyg.css. Discovery session 1797671041355187481, Discover job run 64819212879244 launched 2026-12-19T09:04:28Z by the person's wizard and run by the App service principal (run_as 34022c19-a538-4a3f-8da8-7bb63560c109); still RUNNING at 09:1xZ.
REQ-593d PASS(partial, 1440x900 only) build d3e8b1a94, App https://inspire-c98-wb26r2-3642885996758754.14.azuredatabricksapps.com, shots/W09_launch_desktop_light.png: wizard Data step picked 4 tables as the person, Start launched Discover run 64819212879244 under the App SP. 1280x800 pending (no-launch laptop walk run 428930983165278 on my-uae, results folder /Workspace/Users/<user>/c98wb26r2/wb26r4_20261219T091349Z); build run-as half (builder SP at install) still unproven.
REQ-594i PENDING needs finished discovery (review phase, value dialog, number compared with SQL).
REQ-595b PENDING needs finished discovery and an MVP build.
REQ-589 / REQ-593 / REQ-593b umbrella/superseded, no own acceptance check (unchanged).

wb26r5 notes: laptop walk 428930983165278 (my-uae) FAILED: root cause page.goto net::ERR_NAME_NOT_RESOLVED, the App URL was typed azuredatabricksapps.com; the real host is azure.databricksapps.com (databricks apps get). Walker-input typo, not a product failure. Discover run 64819212879244 TERMINATED:SUCCESS. Resubmitted on my-uae with the correct URL https://inspire-c98-wb26r2-3642885996758754.14.azure.databricksapps.com: review desktop (writes, Recalculate/Accept value) run 486648109757670, review laptop --read-only run 672563642720711, start laptop --no-launch run 839058648023205; result folders /Workspace/Users/amr.ali@databricks.com/c98wb26r2/wb26r5{d,l,s}_20261219T0925-0927Z.
REQ-593d / REQ-594i / REQ-595b still as in wb26r4 (no new PASS yet). MVP build and SQL value check follow. D-33 cleanup pending: App inspire-c98-wb26r2, folder c98wb26r2, schema in inspire_walk_uae2, fixture grants.
WAITING 486648109757670 my-uae when runs 486648109757670, 672563642720711, 839058648023205 are TERMINATED read results.json in each results folder (rows, screenshots, value dialog number), compare the value with SQL, then MVP build for REQ-595b, then D-33 delete App inspire-c98-wb26r2, folder c98wb26r2, schema, fixture grants
