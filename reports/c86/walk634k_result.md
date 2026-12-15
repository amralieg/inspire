# walk634k (REQ-634 generated App, dashboard, Genie), builder for Coordinator 87, branch scratch/c86_walk634k
SETUP PASS: build origin/dev c048bab069d8cf325a1e33ab301a4d71f9abd305 as local release v1.6.2-rc.634 (frontend assets index-B89Kfxt_.js, index-DW2VG1eW.css; assets tar reused from an earlier build, release.py accepted the notebook pin). Installed through the workspace installer (offline, INTERNET_BLOCKED=True) on my-aws: installer run 602202894713345 SUCCESS, App inspire-c87-walk634k RUNNING, https://inspire-c87-walk634k-<workspace-id>.aws.databricksapps.com (full URL in the coordinator message). New App, so no job of its service principal was running. The installer already granted the warehouse (CAN_MANAGE) and the walk SP CAN_USE. I granted the App SP USE CATALOG, USE SCHEMA and SELECT on the scratch source schema (both statements SUCCEEDED).
Start walk (journey.mjs --phase start, 3 source tables): run 337513173706500.
CLEANUP PENDING (D-33): App inspire-c87-walk634k, its install folder, the walk result folders, the scratch schema and volume used to stage the release, and any MVP App, dashboard, job, Genie space or schema the MVP build creates.
SETUP-wizard PASS: J01 home loaded directly (no setup wizard), served assets index-B89Kfxt_.js and index-DW2VG1eW.css equal the build, desktop 1440x900.
Start walk run 337513173706500 SUCCESS: J01, J02, W01-W09, M01 all PASS (clicked Get Started, Start New Discovery, Discover from data, Let me choose tables, through Review and Start), 0 console errors, 0 4xx/5xx. Session 1797370372163651278, Discover job run 394606813589318 started 21:33Z. Shots in the walk results folder.
REQ-634 T-APP-01..05 BLOCKED not yet walked: no use case, so no MVP yet
REQ-634 T-USE-01..05 BLOCKED not yet walked: same
REQ-634 T-DASH-01 (generated dashboard) BLOCKED not yet walked: same
REQ-634 Genie space BLOCKED not yet walked: same
Not worked on: 1280x800 pass of the start walk, Review, Build MVP, the generated-App walks (walk634.mjs needs --genapp, --dash, --genie), cleanup.
WAITING 394606813589318 when the Discover run ends: journey.mjs --phase review --session 1797370372163651278, Build MVP (small scope, Dashboard and Alert on), grant the MVP App SP SELECT on the source schema, then walk634.mjs --genapp/--dash/--genie at both viewports, then D-33 cleanup
