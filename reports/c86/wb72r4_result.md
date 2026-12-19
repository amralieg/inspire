# wb72r3: live-walk proof for REQ-238 REQ-241 REQ-248 REQ-250 REQ-253 (dev 484920d7a)
Carried from wb72r1: no row lines existed (wb72 and wb72r1 only wrote stubs); their install host is gone and no scratch App existed on my-gcp.
wb72r3 rebuilds itself: assets built via the internal pypi-proxy, dry-run v1.6.2-rc.9 of origin/dev 484920d7a being assembled on inspire-w12, scratch App inspire-c98-wb72r3 on my-gcp (catalog c98_wk8_inst).
Builder results read (no walk yet): REQ-248 and REQ-253 are test-suite rows (no UI); REQ-238, REQ-241, REQ-250 need a full published vibe build.
wb72r3 progress: dev e510b05e2 merged in; assets built via pypi-proxy, dry-run v1.6.2-rc.9 assembled (leak scan 0 hits), installer driven to scratch App inspire-c98-wb72r3 on my-gcp (catalog c98_wk8_inst); install running.
REQ-248 NOT-WALKABLE test-suite row (no UI behaviour); proof = builder q248 result (362988e65: exactJsonSites, launchRecordWrite, tabNames, Build-page stop UI test pass); GitHub CI run on this branch to be cited.
REQ-253 NOT-WALKABLE test-suite row (python suites v140/v142/v161/v168/v169; no UI); proof = builder c104w03sr2 result; python suite on serverless my-aws to be cited.
REQ-238 WAITING-WALK needs a published vibe build on the installed App (v6 live plus a candidate view); no walk yet.
REQ-241 WAITING-WALK needs two published builds (keep-previous: v6 live, v7 side App); no walk yet.
REQ-250 WAITING-WALK needs an N06-U01 discovery plus MVP build, then App publish; no walk yet.
Not worked on: all 5 rows are unwalked; GitHub CI does not run on scratch branches (only dev), so the node-suite proof for REQ-248 needs the coordinator's CI; serverless node suites are on hold (D-G13-14).
D-33 to clean after the walks: App inspire-c98-wb72r3, workspace folder c98wb72r3, schema in c98_wk8_inst created by the installer.
WAITING 356619383637985 my-gcp installer run for inspire-c98-wb72r3 (v1.6.2-rc.9 dry-run of dev e510b05e2): when SUCCESS, serve-hash check with smoke.mjs at 1440x900 and 1280x800, then lifecycle.mjs walk for REQ-238/241/250, then delete the App
wb72r4: install run 356619383637985 SUCCESS (my-gcp). App inspire-c98-wb72r3 RUNNING at https://inspire-c98-wb72r3-8259555029405006.gcp.databricksapps.com; no job of the App service principal was active at submit.
wb72r4 smoke PASS: run 1086421928959865 (my-gcp), results /Workspace/Users/amr.ali@databricks.com/walks/wb72r4smoke_20261219T123253Z: 8/8 cells HOME desktop(1440x900), laptop(1280x800), wide, phone x light/dark, status 200, 0 console errors, 0 page errors, 0 4xx/5xx, 8 screenshots. Served asset hash vs build: checked by lifecycle step L01 only if --build is given; two index-*.js exist in the bundle (index-DCl4bUAC.js, index-B0omVahe.js), so L01 detail line must be compared by the next session.
wb72r4 fixture: App SP granted USE CATALOG/USE SCHEMA/SELECT/READ METADATA on c98_wk8_data and CAN_MANAGE on the walks folder; schema c98_wk8_inst.c98_wb72r4_life created for the lifecycle walk (delete after, D-33).
REQ-238 WAITING-WALK lifecycle run 826941661517124 (my-gcp), results /Workspace/Users/amr.ali@databricks.com/walks/wb72r4life_20261219T124012Z
REQ-241 WAITING-WALK same run (keep-previous needs the vibe publish steps)
REQ-250 WAITING-WALK same run (discovery N01 plus MVP build)
REQ-248 NOT-WALKABLE test-suite row, proof pending coordinator CI (see wb72r3 line)
REQ-253 NOT-WALKABLE python suites row, proof pending serverless my-aws run by coordinator
Not worked on: REQ-248/253 suite proof; per-row screenshots for 238/241/250 until the lifecycle run ends.
D-33 still to delete: App inspire-c98-wb72r3, workspace folder c98wb72r3, schemas in c98_wk8_inst (installer one and c98_wb72r4_life), walk result folders under /Workspace/Users/amr.ali@databricks.com/walks.
WAITING 826941661517124 my-gcp lifecycle walk (REQ-238/241/250): when TERMINATED export results from walks/wb72r4life_20261219T124012Z, write one PASS/FAIL line per row with screenshots, then delete the App, schemas and folders (D-33) and report DONE
