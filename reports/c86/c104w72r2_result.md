# c104w72r2 result (REQ-250, REQ-264)
Branch scratch/c98_c104w72 from origin/dev f3d5c064c. No source change: both rows are already on origin/dev.
- Code on dev: 63622dc3d (test: fx71_segment_companions_test.py) and 4ad5700d2 (agent: one companion-reads list for page, dashboard and alert; unwritten companions named), bundle regenerated in 79e5f634c. Earlier builders' ledger evidence: q250n on 4ce27ebf5, q264n on eb7b82fc7 (waiting merge and live walk).
- Lines added/removed: src 0/0, tests 0/0.
- Fixture: schema example_catalog.c98_c104w72_src with customers (150 rows), products (60), orders (200), events (180), column comments.
- Dry-run release v1.6.2-rc.9 of f3d5c064c built (leak scan 0 hits); installer run 1084903703772199 on my-gcp for scratch App inspire-c98-c104w72, still RUNNING at 1115s.
REQ-250 BLOCKED-PENDING live walk: needs installed build, then a finished segmentation run (Discover then Build MVP) on the fixture schema.
REQ-264 BLOCKED-PENDING live walk: same.
D-33 cleanup owed at the end: App inspire-c98-c104w72, schema example_catalog.c98_c104w72_src, workspace folder c98c104w72, any jobs.
Next: when run 1084903703772199 succeeds, check wizard skipped, start Discover on c98_c104w72_src via journey.mjs --phase start, write WAITING for the Discover run.
First installer run 1084903703772199 FAILED: App compute stayed STARTING for 5 min (platform start delay, not the build). Compute was ACTIVE afterwards; re-ran the install once more (same release): run 877849229961835.
Continuation c104w72r1: installer run 877849229961835 SUCCESS; App inspire-c98-c104w72 RUNNING, compute ACTIVE, URL https://inspire-c98-c104w72-8259555029405006.gcp.databricksapps.com. No App service-principal job was running at submit.
Submitted journey.mjs --phase start (wizard skip check, Discover on example_catalog.c98_c104w72_src) as serverless run 519845343536713 on my-gcp; results folder /Workspace/Users/amr.ali@databricks.com/c98c104w72/c104w72r1_20261219T001109Z.
Continuation c104w72r2: run 519845343536713 FAILED at W03_data (locator.click timeout; fail artifact shows the fixture schema "go/inspire cannot read this yet" and tables "No access"). Root cause: fixture schema lacked grants for the walk identity and the App service principal (not infrastructure, not a product bug; documented in app/scripts/live_walk/README.md). Fix: schema-level GRANT USE SCHEMA, SELECT to the walk identity and USE SCHEMA, SELECT, READ METADATA to the App service principal on the scratch schema only. Source change: none (src 0/0, tests 0/0).
Resubmitted journey.mjs --phase start as serverless run 1103125491778386 on my-gcp; results folder /Workspace/Users/amr.ali@databricks.com/c98c104w72/c104w72r2_20261219T003220Z.
WAITING 1103125491778386 my-gcp when it ends: read its results folder (wizard rows, Discover session id); if Discover is submitted, walk REQ-250 and REQ-264 on the finished segmentation run (review phase, then Build MVP) at 1440x900 and 1280x800, then D-33 cleanup (App inspire-c98-c104w72, schema example_catalog.c98_c104w72_src, folder c98c104w72) and DONE
