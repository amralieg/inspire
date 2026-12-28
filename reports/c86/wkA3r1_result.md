# wkA3 result (dev 357905845)
Build: dry-run v1.6.2-rc.9 of origin/dev 357905845; App inspire-c98-wka3 (my-gcp), catalog c98_proofoutcome1, App compute STARTING. Installer run 177572086537684 RUNNING.
Scratch to clean (D-33): App inspire-c98-wka3, schemas in c98_proofoutcome1 made by the installer.
REQ-597 BLOCKED no walk script exists for the permission-matrix check (ledger row is BUILT-UNWALKED, no live acceptance script in app/scripts/live_walk); writing one is product/test work outside this brief
REQ-756 BLOCKED ledger row is ANSWER-DUE (App-side classifier vs more tables comparison for Amr), not a live-walkable check
REQ-758 BLOCKED ledger row is ANSWER-DUE (least-privilege test service principals for the 4-persona walk), not a live-walkable check
REQ-764 PENDING start phase submitted: run 493768399105151 (my-gcp, results /Workspace/Users/amr.ali@databricks.com/walks/wkA3r1_20261219T064155Z, app inspire-c98-wka3, tables c98_wk8_data.fixture.*); App SP granted USE CATALOG, USE SCHEMA, SELECT, READ METADATA on the fixture catalog. Earlier FAIL cause (wkA3 predecessor c104w47): walker read Review and start before use cases were assigned, fixed in 5b36453c6 (on dev). Earlier tiles were AMBER (5 waiting / 1 matched 2 partly 2 waiting, colour order unproven)
D-33 scratch to clean after the walks: App inspire-c98-wka3 (my-gcp) and installer schemas in c98_proofoutcome1; walk job runs
WAITING 493768399105151 my-gcp when the run ends: databricks workspace export-dir the results folder, record M764_start/M764_launch/M764_tiles (fail if no tiles recorded), then submit --phase review --session <id> for M765, then D-33 cleanup (databricks apps delete inspire-c98-wka3 -p my-gcp), write DONE <sha>
