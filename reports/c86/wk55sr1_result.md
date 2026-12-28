wk55s: build v1.6.2-rc.5-dry from dev 47555b1f7 (dry-run release, never published), target App inspire-c98-rc7 on my-gcp (existing App, updated in place; no App created).
Walk scripts on dev: walk442.mjs, walk441a.mjs, valuebar.mjs (REQ-443), walk512b.mjs, walk512f.mjs. Each needs a Discover session id with at least 6 use cases on this App.
Setup notes: rcset file outside git; drive_install needs databricks-sdk (venv in the work folder); rc_release needs --assets as an extracted folder and both dirs as the repo root.
REQ-442 BLOCKED-pending walk run in progress
REQ-441a BLOCKED-pending walk run in progress
REQ-443 BLOCKED-pending walk run in progress
REQ-512b BLOCKED-pending walk run in progress
REQ-512f BLOCKED-pending walk run in progress
wk55sr1: installer run 1015030675725741 SUCCESS; App inspire-c98-rc7 RUNNING on my-gcp (deployment 01f1fbef457e18b8a6c17e5487d37d0d); built index-*.js candidates in bundle: index-Du3_jRmY.js, index-LnQVPQbl.js (served hash is printed by each walk as "asset" and must match one of these).
Walks submitted on my-gcp, session 8824060580295951081 (50 use cases), results under /Workspace/Users/amr.ali@databricks.com/walks/wk55sr1_<row>_20261219T211901Z: REQ-442 run 355342291573702, REQ-441a run 1048477997769163, REQ-443 (valuebar.mjs) run 492155792098620, REQ-512b run 759115520300026, REQ-512f run 576397772825525.
WAITING 355342291573702,1048477997769163,492155792098620,759115520300026,576397772825525 my-gcp when all five are TERMINATED: read each walk.log and shots from the results folders, compare served asset hash to the built hash, write one PASS/FAIL line per row (viewports 1440x900,1280x800), fix any FAIL with a fail-first test, then DONE
