REQ-531 pending walk
REQ-532 pending walk
REQ-599 pending walk
REQ-619 pending walk
Build: v1.6.2-rc.9 dry-run of origin/dev 484920d7a, scratch App inspire-c98-wb77 on my-aws (installer run 906147520338554 TERMINATED:SUCCESS); grants on amr_ali_cat_02 done (walk identity: USE CATALOG, BROWSE, USE SCHEMA, SELECT, READ VOLUME; App SP: USE CATALOG, USE SCHEMA, SELECT, READ METADATA).
Not yet started: REQ-531, REQ-532, REQ-599, REQ-619 walks (read ledger row and builder result, then walk on the same App).
D-33 cleanup still owed at DONE: App inspire-c98-wb77, installer folder c98wb77, schemas and jobs of the install.
REQ-643 FAIL(so far) run 479715643856742 my-aws, build v1.6.2-rc.9 of dev 484920d7a, App inspire-c98-wb77, catalog amr_ali_cat_02 (214 schemas): both viewports reached data > catalog ticked > tree (1 checkbox) then timed out 90s on 'tree reports ready' (Next disabled); 0 console errors, no 4xx/5xx; first file to look at: app/scripts/live_walk/walk643.mjs tree step, or the wizard tree step if the scan of a large catalog never finishes. Earlier q643n PASS used another catalog on my-gcp.
Fixture note: CREATE CATALOG for a small fixture was refused: "PERMISSION_DENIED: Principal 'Amr Ali' does not have CREATE CATALOG on Metastore 'metastore_aws_us_east_1'." Other small catalogs belong to other owners, so no grants on them.
wb77r2: walk643.mjs gained --waitMs and logs the dialog text when a wait times out; resubmitted once (same build) with --waitMs 420000 --noLaunch, run 1049314964678326, results /Workspace/Users/amr.ali@databricks.com/c98wb77/wb77r2_20261219T122552Z.
REQ-531 pending walk
REQ-532 pending walk
REQ-599 pending walk
REQ-619 pending walk
D-33 cleanup still owed at DONE: App inspire-c98-wb77, installer folder c98wb77, schemas and jobs of the install.
WAITING 1049314964678326 my-aws read results.json and walk.log from the results folder above (STUCK line shows the dialog text), record REQ-643 PASS|FAIL, then walk REQ-531 REQ-532 REQ-599 REQ-619 on App inspire-c98-wb77 and clean up per D-33
