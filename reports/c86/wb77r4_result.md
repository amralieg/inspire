Build: v1.6.2-rc.9 dry-run of origin/dev 484920d7a, scratch App inspire-c98-wb77 on my-aws (installer run 906147520338554 TERMINATED:SUCCESS); grants on amr_ali_cat_02 done (walk identity: USE CATALOG, BROWSE, USE SCHEMA, SELECT, READ VOLUME; App SP: USE CATALOG, USE SCHEMA, SELECT, READ METADATA).
Not yet started: REQ-531, REQ-532, REQ-599, REQ-619 walks (read ledger row and builder result, then walk on the same App).
D-33 cleanup still owed at DONE: App inspire-c98-wb77, installer folder c98wb77, schemas and jobs of the install.
REQ-643 FAIL(so far) run 479715643856742 my-aws, build v1.6.2-rc.9 of dev 484920d7a, App inspire-c98-wb77, catalog amr_ali_cat_02 (214 schemas): both viewports reached data > catalog ticked > tree (1 checkbox) then timed out 90s on 'tree reports ready' (Next disabled); 0 console errors, no 4xx/5xx; first file to look at: app/scripts/live_walk/walk643.mjs tree step, or the wizard tree step if the scan of a large catalog never finishes. Earlier q643n PASS used another catalog on my-gcp.
Fixture note: CREATE CATALOG for a small fixture was refused: "PERMISSION_DENIED: Principal 'Amr Ali' does not have CREATE CATALOG on Metastore 'metastore_aws_us_east_1'." Other small catalogs belong to other owners, so no grants on them.
wb77r2: walk643.mjs gained --waitMs and logs the dialog text when a wait times out; resubmitted once (same build) with --waitMs 420000 --noLaunch, run 1049314964678326, results /Workspace/Users/amr.ali@databricks.com/c98wb77/wb77r2_20261219T122552Z.
D-33 cleanup still owed at DONE: App inspire-c98-wb77, installer folder c98wb77, schemas and jobs of the install.
wb77r3: wb77r2 run 1049314964678326 failed on the walker, not the App: catalog amr_ali_cat_02 has 5353 tables (>100), so the Classify step by design starts with 0 in / 5353 out and Next stays disabled (dialog text in the run's walk.log STUCK line). Root cause is the walker (walk643.mjs never moved anything to Included); fixed in 633d14905 with a test. No catalog with <=100 tables that I can grant on exists on my-aws (fins_genie_kit, 58 tables: GRANT refused "Principal 'Amr Ali' does not have MANAGE on Catalog 'fins_genie_kit'").
REQ-643 resubmitted run 880978779219539 my-aws, walker 633d14905 (moves one schema to Included), results /Workspace/Users/amr.ali@databricks.com/c98wb77/wb77r3_20261219T130535Z
Scout notes for the four unwalked rows (from builder results; no walk script exists on any of their branches except walk599.mjs on c98_h532, which checks the wizard access line as admin only):
REQ-531: needs a built MVP App with discovered data; check the record drawer shows the "Compared-to-the-rest" line; evidence so far serverless pytest run 613297698013448.
REQ-532: needs a built MVP App plus a gain-kind record; labels "Gain", "Loss (at risk)" and the Dashboard "Could save" tile.
REQ-599: needs a second identity without SELECT to see "Request access"; a single-admin workspace cannot supply it (record BLOCKED with that reason if no second identity exists).
REQ-619: needs an installed App plus a 600-use-case discovery; "Show all 600" then last row "Scale case 600" attaches at both viewports; no step seeds it.
REQ-643 PASS 484920d7a run 880978779219539 my-aws shots/REQ-643_desktop.png,shots/REQ-643_laptop.png App https://inspire-c98-wb77-7474654331476930.aws.databricksapps.com build v1.6.2-rc.9: both viewports (1440x900, 1280x800) walked catalog ticked > schema moved to Included > tree > links > filters > domains > review > launch (POST /api/inspire/runplans/launch 202); 0 console errors, 0 page errors, no 4xx/5xx; results /Workspace/Users/amr.ali@databricks.com/c98wb77/wb77r3_20261219T130535Z/wb77r3_20261219T130535Z
REQ-531 pending walk
REQ-532 pending walk
REQ-599 pending walk
REQ-619 pending walk
