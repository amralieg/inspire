# walkmvp3 result (profile my-gcp)
BUILD origin/dev 216e52f09 (ancestor check ok). App inspire-c78-walk506b (reused, no job of its service principal running at submit), URL https://inspire-c78-walk506b-8259555029405006.gcp.databricksapps.com, serves index-CJWa6a3o.js / index-DW2VG1eW.css (served_assets.txt of the walk).
FIXTURE neutral synthetic tables c78_walkdev.c79_mvp3.customers and .orders (scratch catalog). Earlier run 402458472244239 failed at W03_data: the walk user (inspire_test_nonadmin) had no SELECT on the schema. I granted USE_SCHEMA, SELECT, READ_METADATA on the fixture schema to the walk user and SELECT, USE_SCHEMA to the App service principal (SHOW GRANTS confirms); no grant was refused.
STEP 1 Discover launch (journey.mjs --phase start, desktop): run 428795570048544 SUCCESS, rows J01..W09, M01 all PASS, no console errors, no 4xx/5xx. Session 1797298138018922157, Discover run 476478245686282. Results /Workspace/Users/amr.ali@databricks.com/walks/mvp3start_20261215T012708Z.
KNOWN RISK: walkwork1 found installed MVP Apps on my-gcp answering /api/app 500 (No module named 'requests'); a new MVP build on dev 216e52f09 may hit the same.
REQ-040 BLOCKED no built MVP yet (Discover run 476478245686282 still running; Build MVP, then walk, is next)
REQ-041 BLOCKED same
REQ-042 BLOCKED same
REQ-061 BLOCKED same
REQ-067 BLOCKED same
REQ-051 BLOCKED same
REQ-052 BLOCKED same
NOT WORKED ON: the MVP build and all 7 row walks at both viewports.
WAITING 476478245686282 when the Discover job ends: Build MVP on one use case of session 1797298138018922157 (wizard: Recommended, App with Genie, Create a new App, Next, Build; probe script buildmvp_probe_c79.mjs on origin/scratch/c79_walkmvp2), record the MVP build run id, grant the new MVP App's service principal read on the fixture, then walk the 7 rows at 1440x900 and 1280x800.
WAITING 476478245686282 when Discover ends: Build MVP, then walk 7 rows
