# walkwiz6 result
Base: scratch/c80_walkwiz5 merged with origin/dev (already up to date). App inspire-c79-walkwiz1 on my-adp, https://inspire-c79-walkwiz1-7405617889454112.12.azure.databricksapps.com. Discover run 536081525234167 (my-adp) is SUCCESS; session 1797327412483716175. No job of the App service principal was running at 10:03Z.
Added walk script app/scripts/live_walk/walkwiz6_build.mjs (Build MVP wizard from the Review list, one shot per step per viewport; --launch presses the final Build, desktop only). No product code changed.
Exploration walk run 931399893120213 (my-adp, walkwiz6_build.mjs, no --launch, desktop and laptop) submitted 10:05Z; results folder /Workspace/Users/amr.ali@databricks.com/walks_c80wiz6/wiz6explore_20261215T100533Z (shots/, results.json, meta.json). Still RUNNING after 5 min.
REQ-054 BLOCKED needs a built MVP; wizard walk not finished yet
REQ-062 BLOCKED needs a built MVP; wizard walk not finished yet
WAITING 931399893120213 read results.json/meta.json in the folder; if B01-B13 PASS at both viewports, rerun walkwiz6_build.mjs with --launch (same --session) to start the MVP build, record its job run id, then walk REQ-054 (Save the scenario button disabled reason) and REQ-062 (rebuild keeps decision list) on the built MVP App
