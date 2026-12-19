# c104w110r6 result (REQ-BIG-01, REQ-E2E-01, REQ-UPG-01)
Base origin/dev aa1381c5c. Earlier results found: BIG-01 fix on dev (8242c1010, 96a185eaa; qbig01 result 74a05ec3c); UPG-01 settings walk PASS both viewports (qupg01r9, 5d4db5e6c) and fix on dev; E2E-01 B04, B05 PASS (qe2e01r5, cc9e26ed1), B01 FAIL (walker has no state for an already-built row), B06 FAIL (MVP built without Dashboard or Alert). Not redone.
Fixture (my-gcp, existing catalog amrali_wwi): schema c98_c104w110_src with customers, products, orders, events (60-200 rows, column comments).
Build: dry-run release v1.6.2-rc.9 of dev aa1381c5c in progress; install on scratch App inspire-c98-c104w110 pending.
Created for D-33 cleanup: schema amrali_wwi.c98_c104w110_src, App inspire-c98-c104w110 (not yet created), folders c98c104w110.
Not worked on: other REQ rows.
BIG-01 PASS/FAIL: not walked (needs a result above 25 MiB; no such dataset).
E2E-01 / UPG-01: not walked yet.
Continuation c104w110r1: rebuilding dry-run release on my-gcp (previous build left no run id); fixture schema verified present. Settings file ~/rcset_c104w110r1.json.
Continuation c104w110r2: r1 build failed (infrastructure: assets/cli/databricks-cli-aarch64.zip missing from its work folder at the release build step). Resubmitted once in own folder on my-gcp (settings ~/rcset_c104w110r2.json, log c98w/c104w110r2/it/rel.log, started 01:11Z); wheels/assets built, release step running.
Created for D-33 cleanup: schema amrali_wwi.c98_c104w110_src, App inspire-c98-c104w110r2 (not yet created), folder c98c104w110r2.
Continuation c104w110r3: r2 work folder lost (Arclet changed), rebuilding dry-run v1.6.2-rc.9 in own folder on my-gcp (settings ~/rcset_c104w110r3.json, fixture schema re-verified: 4 tables). Created for D-33: schema amrali_wwi.c98_c104w110_src, App inspire-c98-c104w110r3, folder c98c104w110r3.
Continuation c104w110r4: r3 folder lost, but the original c104w110 build was complete: dry-run v1.6.2-rc.9 of dev aa1381c5c installed on scratch App inspire-c98-c104w110 (my-gcp, installer run SUCCESS, App RUNNING). No rebuild needed. Walks use that App and fixture schema amrali_wwi.c98_c104w110_src.
Discover start walk (journey.mjs --phase start, 4 fixture tables) submitted: run 349979667120140 my-gcp, results folder /Workspace/Users/amr.ali@databricks.com/c98c104w110r4/c104w110r4_20261219T013835Z.
Created for D-33 cleanup: schema amrali_wwi.c98_c104w110_src, App inspire-c98-c104w110, workspace folders c98c104w110 and c98c104w110r4.
Not worked on: other REQ rows; BIG-01 live walk (no >25 MiB result dataset).
Continuation c104w110r5: run 349979667120140 (walk journey.mjs --phase start, two attempts) FAILED at W03_data, root cause not infrastructure: the App service principal cannot read the fixture schema because the App was installed with the data catalog equal to the install catalog, so the installer's default data-catalog grant did not cover it (walker message: install with amrali_wwi as a data catalog and not as the install catalog). J01, J02, W01, W02 passed; W04-W09 BLOCKED behind W03. No product code fault; no GRANT run by me.
Fix: reinstalled the same dry-run v1.6.2-rc.9 on a new scratch App inspire-c98-c104w110r5 (my-gcp) with install catalog amrali_cat and the default data catalogs (includes amrali_wwi). Settings ~/rcset_c104w110r5.json, log c98w/c104w110r5/it/install.log.
Created for D-33 cleanup: schema amrali_wwi.c98_c104w110_src, Apps inspire-c98-c104w110 (superseded) and inspire-c98-c104w110r5, schema amrali_cat._inspire (from the install), workspace folders c98c104w110, c98c104w110r4, c98c104w110r5.
Installer job on my-gcp submitted 02:02Z: run 371929138826579 (App inspire-c98-c104w110r5, install catalog amrali_cat). Rows: setup-wizard-skipped, E2E-01, BIG-01, UPG-01 not yet walked (no PASS/FAIL claimed).
Not worked on: other REQ rows; BIG-01 live walk (no >25 MiB result dataset).
Continuation c104w110r6: checking installer run 371929138826579 on my-gcp.
Continuation c104w110r6: r5 installer run 371929138826579 FAILED at step_create_app_and_find_sp: "Failed to create app inspire-c98-c104w110r5. Workspace has reached the maximum limit of 100 apps" (infrastructure, workspace app quota; not a product fault). Deleted my own superseded App inspire-c98-c104w110 (D-33) to free a slot; resubmitting the install once.
Install resubmitted once on my-gcp as App inspire-c98-c104w110r6 (install catalog amrali_cat, default data catalogs; settings ~/rcset_c104w110r6.json, log c98w/c104w110r6/it/install.log). Created for D-33: App inspire-c98-c104w110r6, schema amrali_wwi.c98_c104w110_src, schema amrali_cat._inspire, workspace folders c98c104w110r4, c98c104w110r5, c98c104w110r6; deleted: App inspire-c98-c104w110.
