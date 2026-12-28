# wkA3r2 result (dev 357905845)
Build: dry-run v1.6.2-rc.9 of origin/dev 357905845; App inspire-c98-wka3 (my-gcp), catalog c98_proofoutcome1, App compute STARTING. Installer run 177572086537684 RUNNING.
Scratch to clean (D-33): App inspire-c98-wka3, schemas in c98_proofoutcome1 made by the installer.
REQ-597 BLOCKED no walk script exists for the permission-matrix check (ledger row is BUILT-UNWALKED, no live acceptance script in app/scripts/live_walk); writing one is product/test work outside this brief
REQ-756 BLOCKED ledger row is ANSWER-DUE (App-side classifier vs more tables comparison for Amr), not a live-walkable check
REQ-758 BLOCKED ledger row is ANSWER-DUE (least-privilege test service principals for the 4-persona walk), not a live-walkable check
REQ-764 PENDING start phase run 493768399105151 SUCCESS (see M764 lines below)
D-33 scratch to clean after the walks: App inspire-c98-wka3 (my-gcp) and installer schemas in c98_proofoutcome1; walk job runs
M764_start PASS build v1.6.2-rc.9 of dev 357905845, App https://inspire-c98-wka3-8259555029405006.gcp.databricksapps.com, desktop 1440x900, wizard Match path to Start, no console errors, no 4xx/5xx, assets index-DI01s6Qu.js, run 493768399105151 (my-gcp), shot shots/M764_start_desktop.png
M764_launch PASS same build/App, desktop, Start clicked, session 1797662745161745293 run 983528204035408 launched, no console errors, no 4xx/5xx, shot shots/M764_launch_desktop.png
M764_tiles FAIL not proven: 5 tiles recorded (no empty-tile case) but the Match run was still unfinished at both captures (desktop 5 waiting, laptop 1 matched, 2 partly matched, 2 waiting at 1280x800), so the green, blue, yellow, red order and colours were never observed on a finished run; walk rag AMBER, run 493768399105151, shots shots/M764_tiles_desktop.png, shots/M764_tiles_laptop.png. Repro: re-run --phase start and watch the Monitor until the run finishes; first file: app/scripts/live_walk/walk764765.mjs (watchSession budget, ends AMBER when the run outlasts it)
WAITING 557015868855286 my-gcp when the run ends: export results.json from /Workspace/Users/amr.ali@databricks.com/walks/wkA3r2_20261219T070803Z, record M765_score (PASS only if scores 0-10 and label present), then D-33 cleanup (databricks apps delete inspire-c98-wka3 -p my-gcp, installer schemas in c98_proofoutcome1, walk jobs), write DONE <sha>
