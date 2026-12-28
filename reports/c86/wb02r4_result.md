# wb02r2 live-walk proof (continues wb02r1) (dev cbd61fded)
Build: dry-run v1.6.2-rc.7 of origin/dev cbd61fded. Scratch App inspire-c98-wb02 on my-uae, catalog inspire_01 (my-aws refused the create: "Workspace has reached the maximum limit of 100 apps", installer run 447935159580272; my-gcp is at 100 too).
Installer run 402044755433240 on my-uae submitted 13:21Z. Walks not started: they need the installed App.
Created (D-33, to delete after the walk): App inspire-c98-wb02, workspace folder c98wb02, schema(s) in inspire_01 made by the installer.
REQ-460 PENDING walk460.mjs needs a built MVP that shares its App (two MVP builds)
REQ-546 PENDING walkwkui546.mjs, no args
REQ-AUD-03 PENDING walkaud03.mjs needs a session and an unreadable table
REQ-E2E-01 PENDING full chain Discover to MVP run
REQ-048 PENDING not walkable per builder (30M-row scheduled run, D-NO30M); needs a decision
REQ-070 PENDING dev CI on GitHub is pending/cancelled for the dev head; serverless node suites on hold (REQ-1471)
Continuation wb02r1: installer run 402044755433240 SUCCESS; App https://inspire-c98-wb02-3642885996758754.14.azure.databricksapps.com (SP client id in the App record). Walk base /Workspace/Users/amr.ali@databricks.com/walks_wb02r1.
REQ-546 walk submitted: run 948834666841674 results /Workspace/Users/amr.ali@databricks.com/walks_wb02r1/w546_20261219T133238Z
wb02r2: run 948834666841674 was a product-walk FAIL, not infra: walk exit rc=1 because the default fixture catalog (amrali_cat) does not exist on my-uae; both viewports "BLOCKED: no partly readable catalog" (no console/page/4xx errors). Fixture fix (scratch grant only, no product change): App SP d1043741 now has USE CATALOG only on inspire_walk_uae2_noacc (was full read; restore after the walk).
REQ-546 resubmitted: run 734325648170771 my-uae (--catalog inspire_walk_uae2_noacc), results /Workspace/Users/amr.ali@databricks.com/walks_wb02r2/wb02r2_20261219T134950Z
D-33 to delete at the end: App inspire-c98-wb02, folder c98wb02, installer schemas in inspire_01, walk folders walks_wb02r1 and walks_wb02r2; restore the App SP grants on inspire_walk_uae2_noacc.
wb02r3: run 734325648170771 SUCCESS, results exported from /Workspace/Users/amr.ali@databricks.com/walks_wb02r2/wb02r2_20261219T134950Z/results.json
REQ-546 PASS dev cbd61fded run 734325648170771 my-uae App https://inspire-c98-wb02-3642885996758754.14.azure.databricksapps.com viewports 1440x900 (REQ-546_desktop) and 1280x800 (REQ-546_laptop) rag PASS both, 0 console errors, 0 page errors, 0 4xx/5xx responses except the expected 403 body of POST /api/run/check listing the unreadable tables (the access-request dialog payload under test); screenshots shots/REQ-546_desktop.png, shots/REQ-546_laptop.png in the run folder
wb02r3: REQ-546 recorded. Discovery start walk (journey.mjs --phase start, tables inspire_walk_uae2.c98_wb73_fx.customers,orders) submitted: run 24994289534857 my-uae, results /Workspace/Users/amr.ali@databricks.com/walks_wb02r3/wb02r3_20261219T135803Z. It yields the session id needed by walkaud03.mjs (--session, --unreadable inspire_walk_uae2_noacc.w5.txn_private) and walk460.mjs (needs a built MVP sharing an App). REQ-460, REQ-AUD-03, REQ-E2E-01, REQ-048, REQ-070 still PENDING.
D-33 to delete at the end: App inspire-c98-wb02, folder c98wb02, installer schemas in inspire_01, walk folders walks_wb02r1, walks_wb02r2, walks_wb02r3; restore the App SP grants on inspire_walk_uae2_noacc.
WAITING 24994289534857 my-uae export /Workspace/Users/amr.ali@databricks.com/walks_wb02r3/wb02r3_20261219T135803Z/results.json, read the session id, record the start row, then submit walkaud03.mjs -- --session <id> --unreadable inspire_walk_uae2_noacc.w5.txn_private, then walk460 once an MVP is built, then REQ-048/REQ-070 per notes and D-33 cleanup
wb02r4: run 24994289534857 SUCCESS (my-uae). Discovery start walk journey.mjs --phase start: 13 rows PASS (J01 J02 W01-W09 REQ-603_classify_links M01), 0 console/page errors, 0 bad responses. Session id 1797688987624352139; it launched discovery run 760427977458002 (RUNNING at 14:08Z on my-uae); that run must finish and an MVP be built before walk460.
REQ-E2E-01 PENDING start leg PASS (run 24994289534857); Discover-to-MVP run 760427977458002 still running, chain not complete.
wb02r4: REQ-AUD-03 walk submitted run 102013011088144 my-uae (session 1797688987624352139, --unreadable inspire_walk_uae2_noacc.w5.txn_private), results /Workspace/Users/amr.ali@databricks.com/walks_wb02r4/wb02r4_20261219T140830Z
REQ-048 NOT-WALKABLE per builder q048 (30M-row scheduled run, D-NO30M); pin tests pass on dev (a60e0f6e9); no live proof, recorded unproven.
REQ-070 PENDING needs GitHub CI on dev/branch: dev heads 56d14ea0e pending, cbd61fded in_progress, earlier ones cancelled; serverless node suites on hold (REQ-1471).
D-33 to delete at the end: App inspire-c98-wb02, folder c98wb02, installer schemas in inspire_01, walk folders walks_wb02r1..r4; restore the App SP grants on inspire_walk_uae2_noacc.
WAITING 102013011088144 my-uae export /Workspace/Users/amr.ali@databricks.com/walks_wb02r4/wb02r4_20261219T140830Z/results.json, record REQ-AUD-03 PASS/FAIL, then walk460.mjs once discovery run 760427977458002 finishes and an MVP is built (--session 1797688987624352139 --uc <id> --others <names>), then REQ-070 GitHub CI check and D-33 cleanup
