# c104w75c1r4s result (REQ-099, REQ-101, REQ-104, REQ-125)
Continuation of c104w75. Prior row lines (superseded as walks complete):
REQ-099 BLOCKED code on dev 87b49125b; no live walk this session: dry-run release build failed (below)
REQ-101 BLOCKED code on dev 22af94836; no live walk this session: same build failure
REQ-104 BLOCKED code on dev 1d7a75135; no live walk this session: same build failure
REQ-125 BLOCKED prior live PASS on build 503414f90 stands; no new walk: same build failure
Blocker re-check: FileNotFoundError did not reproduce; dry-run build run again from branch head with assets built via build_via_proxy (profile my-uae).
Fixture: schema c98_c104w75c1_src (customers, products, orders, events) created in an existing writable catalog on my-uae; cleanup owed.
Dry-run release v1.6.2-rc.9 of branch head built and leak-scanned clean (0 hits); the FileNotFoundError does not reproduce (app/dbx_inspire_ai_agent.ipynb present, bundle-agent-notebook leaves no diff). Installer run 226863804606620 on my-uae, scratch App inspire-c98-c104w75c1.
SETUP-SKIP PASS build v1.6.2-rc.9 dry-run (branch head 667d9979e), App https://inspire-c98-c104w75c1-3642885996758754.14.azure.databricksapps.com, serverless walk run 492141727148046 my-uae: envSkipsSetupWizard=true, no wizard text on home, 1440x900 and 1280x800, 0 console errors, 0 4xx/5xx, served assets index-BWby2VSo.js and index-BHxzpTyg.css
Fixture grants (own schema only): App service principal USE CATALOG, USE SCHEMA, SELECT, READ METADATA; walk identity USE CATALOG, USE SCHEMA, SELECT. First Discover-start walk 201550200790018 FAILED at W03 (App SP could not read schema); fixed by those grants.
Cleanup owed (D-33): App inspire-c98-c104w75c1, schema c98_c104w75c1_src, install catalog c98_c104w75c1_inst if created, walk folders under walks/c104w75c1r1_*.
REQ-099 BLOCKED walk not yet started: needs finished Discover run, then built MVP App for Save spinner
REQ-101 BLOCKED walk not yet started: needs finished Discover run and Build page
REQ-104 BLOCKED walk not yet started: needs finished Discover run and Build page
REQ-125 BLOCKED walk not yet started: needs finished Discover run, Implement step
Discover started: walk 784472128394356 PASS W01-W09 and M01 (desktop), session 1797661661556957978, run 279495839931011, scratch App inspire-c98-c104w75c1.
Review phase walk submitted: run 373989171502285 my-uae (journey.mjs --phase review --session 1797661661556957978 --wait), results folder walks_c104w75c1r2/c104w75c1r2_20261219T064504Z. Rows REQ-099 REQ-101 REQ-104 REQ-125 still not walked.
Run 373989171502285 (review --wait) FAILED on my-uae: walker bug, not product. Session 1797661661556957978 was already done (100%) at 06:43Z, but the --wait loop waits for a "Databricks job:" line that never appears, polled 90 min, the walk token expired (page landed on login), then M02 FAIL and openReview timed out. First file to look at: app/scripts/live_walk/journey.mjs lines 249-262 (wait loop). Workaround: review phase resubmitted without --wait.
Resubmitted review walks on my-uae, no --wait: desktop run 510649365792898, laptop run 291734919731001 (folders walks_c104w75c1r3_desktop and walks_c104w75c1r3_laptop). REQ-099 REQ-101 REQ-104 REQ-125 rows still not walked; D-33 cleanup (App inspire-c98-c104w75c1, schema c98_c104w75c1_src, walk folders walks_c104w75c1r*) still owed.
Review-phase walks of c104w75c1r3 finished: desktop run 510649365792898 and laptop run 291734919731001 (my-uae), R01_list R02_detail R03_value PASS on both viewports, 0 console errors, 0 bad responses. They cover Review list, detail and Value only; none of REQ-099/101/104/125 is exercised by them, so those rows stay unwalked.
Session 1797661661556957978 has no built MVP (usecase-assets is empty), so REQ-099 (Save busy state in the built MVP shell), REQ-101 (failing build) and REQ-104 (Build next on a built App) need a Build MVP first.
Walker change: journey.mjs gains --groups COLUMN (REQ-125: no 'Open to list tables' text, Load groups lists tick boxes, ticking one adds a group chip), used with --phase start --no-launch so no Discover run starts.
REQ-125 walk submitted: run 1095413415611594 my-uae (results folder walks_c104w75c1r4s/c104w75c1r4s_20261219T105515Z), 1440x900 and 1280x800 per journey phase start.
REQ-099 BLOCKED not walked: needs a built MVP App (Build MVP on the session, then Save on Value at stake)
REQ-101 BLOCKED not walked: needs a Build MVP run that fails and the Build page
REQ-104 BLOCKED not walked: needs a built App Build page with sibling use cases
REQ-125 BLOCKED walk run 1095413415611594 in flight
Cleanup owed (D-33): App inspire-c98-c104w75c1, schema c98_c104w75c1_src, walk folders walks_c104w75c1r*.
WAITING 1095413415611594 my-uae when it ends: export its folder, record REQ-125 PASS or FAIL per viewport, then submit Build MVP on session 1797661661556957978 for REQ-099 REQ-101 REQ-104 and D-33 cleanup
