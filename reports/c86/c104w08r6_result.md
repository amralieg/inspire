# c104w08r6 result (carries c104w08r4 lines) (REQ-199, REQ-336, REQ-0821, REQ-1225, REQ-1229)

Build: dry-run release v1.6.2-rc.8-dry of origin/dev (HEAD c0272a693), built on inspire-w11 via ~/inspire_kit, leak scan 0 hits, nothing published.
Install: profile my-gcp, catalog amrali_wwi (existing; none created), scratch App inspire-c98-c104w08, installer run 739985042260307 FAILED (App compute still STARTING after the installer's 5 min wait: RuntimeError, compute ACTIVE minutes later); re-ran once: installer run 142660671651795.
Prior evidence (scout summary of earlier builder reports): all five rows were closed by unit/UI tests only, none walked live; REQ-336 appears in none of them.

REQ-199 BLOCKED not yet walked: waiting on installer run 142660671651795
REQ-336 BLOCKED not yet walked: waiting on installer run 142660671651795
REQ-0821 BLOCKED not yet walked: waiting on installer run 142660671651795
REQ-1225 BLOCKED not yet walked: waiting on installer run 142660671651795
REQ-1229 BLOCKED not yet walked: waiting on installer run 142660671651795

Created for D-33 cleanup: App inspire-c98-c104w08 (scratch), workspace folder c98c104w08, schema/objects the installer creates in amrali_wwi.


c104w08r1 note: the coordinator reported run 739985042260307 (first installer attempt, FAILED: App compute still STARTING after the installer's 5 min wait, already recorded above). The re-run 142660671651795 is the live one and was RUNNING at this check; no resubmit needed.

c104w08r2: installer run 142660671651795 TERMINATED SUCCESS on my-gcp; App inspire-c98-c104w08 RUNNING at https://inspire-c98-c104w08-8259555029405006.gcp.databricksapps.com (build c0272a693, v1.6.2-rc.8-dry). No active run belongs to the App's service principal (checked with jobs list-runs --active-only).
Fixtures: schema c98_wk8_data.c98_c104w08r2_fx (5 tables, created by me), granted to the App SP and account users. Added to D-33 cleanup.
Submitted walks (workspace folder /Workspace/Users/amr.ali@databricks.com/c98-c104w08r2-walks): setup-skip walkSetupSkipped run 543227808825566; journey --phase start --ttfuc run 612561143584179 (starts a discovery run for REQ-0821, REQ-1225, REQ-199, REQ-1229).


c104w08r3 (build c0272a693, v1.6.2-rc.8-dry, App https://inspire-c98-c104w08-8259555029405006.gcp.databricksapps.com, profile my-gcp):
SETUP-SKIP PASS walk run 543227808825566: wizard skipped, 1440x900 and 1280x800 both PASS, 0 console errors, 0 4xx/5xx, shots in workspace c98-c104w08r2-walks/c104w08r2_20261218T201003Z/shots
JOURNEY-START PASS (desktop 1440x900) walk run 612561143584179: J01..W09, M01 all PASS, 0 console errors, 0 4xx/5xx; served assets index-BWby2VSo.js, index-BHxzpTyg.css, ImplementWizard-DhFHSPka.css; discovery run 676705541103252 (RUNNING at 20:21Z, session 1797624786326567428)
REQ-0821 PARTIAL desktop PASS: first use case card on the Monitor board 177 s after Start (n=1; ledger baseline median 484 s, p90 587 s, n=17); laptop 1280x800 walk submitted: run 726703186498774 (own discovery run)
REQ-336 PASS on the installed build: exported the deployed bundle (47 files) and applied the repo's own denylist digests (44 names, noCompanyNames.test.js logic): 0 hits in first-party files; 8 hits are vendored third-party data (IANA media-type "vnd.tmobile-livetv" in mime-db inside server.js, public TLD list in swagger-ui-bundle.js), not a customer name. Repo gate node --test backend/test/noCompanyNames.test.js: 11 pass 0 fail. Scanner is a one-off script outside git.
REQ-199 BLOCKED not yet walked: needs finished discovery run 676705541103252 (review rows, vibe grouping)
REQ-1225 BLOCKED not yet walked: needs finished discovery run 676705541103252 (walk812.mjs --session 1797624786326567428)
REQ-1229 BLOCKED not yet walked: needs finished discovery run 676705541103252 (mvp.mjs --session 1797624786326567428)

Created for D-33 cleanup: App inspire-c98-c104w08, schema c98_wk8_data.c98_c104w08r2_fx, workspace folders c98-c104w08r2-walks and c98-c104w08r3-walks, installer objects in amrali_wwi, folder c98c104w08, discovery runs' outputs.

c104w08r5 (build c0272a693, App https://inspire-c98-c104w08-8259555029405006.gcp.databricksapps.com, my-gcp):
REQ-0821 PASS laptop 1280x800: walk run 726703186498774 (folder c98-c104w08r3-walks/c104w08r3L_20261218T202256Z), journey J01..W09 and M01 all PASS, 0 console errors, 0 4xx/5xx, shots J01..M01_laptop_light.png downloaded; own discovery run 335112778591608 (session 1797625521042589730) first use case card at 177.3 s after Start per results.json meta.ttfucSeconds (desktop reported 177 s; both n=1, baseline median 484 s, p90 587 s). The laptop sampler wrote snapshots only to 120 s (cards=0), so the 177 s comes from the walk's own meta, not the snapshot file.
Refused step: cancelling that laptop discovery run 335112778591608 (my own run) was denied by the permission classifier; left to finish, listed for D-33.
Submitted on session 1797624786326567428 (finished run 676705541103252): REQ-1225 walk812 run 157701271676917, REQ-199 journey review run 993625535140875, folder /Workspace/Users/amr.ali@databricks.com/c98-c104w08r3-walks (c104w08r5a_*, c104w08r4b_*).
Not submitted yet: REQ-1229 mvp.mjs (desktop, then laptop): a Build MVP changes the session, so it runs after the two walks above end.
Extra D-33 items: laptop session discovery run 335112778591608 outputs, folders c104w08r5a_*, c104w08r4b_*.


c104w08r5 (build c0272a693, App https://inspire-c98-c104w08-8259555029405006.gcp.databricksapps.com, my-gcp):
REQ-1225 PASS walk812.mjs run 157701271676917 on session 1797624786326567428 (folder c98-c104w08r3-walks/c104w08r4a_20261218T203431Z): rows REQ-812_desktop 1440x900 and REQ-812_laptop 1280x800 both PASS, 0 console errors, 0 page errors, 0 4xx/5xx; shots REQ-812_desktop.png, REQ-812_laptop.png downloaded (the walk's own id is REQ-812, value map wave chart, mapped to REQ-1225 by the brief).
REQ-199 PASS (desktop 1440x900 only) journey.mjs --phase review run 993625535140875 (folder c104w08r4b_20261218T203515Z): R01_list, R02_detail, R03_value PASS, 0 console errors, 0 4xx/5xx; value API calls all 200 incl. run-review, answers/history, scope, preview; value saved; shots R01_list_desktop_light.png, R02_detail_desktop_light.png, R03_value_desktop_light.png. Laptop 1280x800 not walked for REQ-199 (the review phase ran desktop only).
REQ-1229 BLOCKED desktop walk submitted: mvp.mjs --vp desktop run 235140932331192 (folder c98-c104w08r3-walks/c104w08r5d_20261218T204954Z); laptop not yet submitted (a Build MVP changes the session, so it runs after desktop ends).
No job of the walk user besides other builders' runs was active on my-gcp at submit; none was this App's.


c104w08r6 (build c0272a693, App https://inspire-c98-c104w08-8259555029405006.gcp.databricksapps.com, my-gcp):
REQ-1229 FAIL desktop 1440x900 (first attempt, run 235140932331192, folder c98-c104w08r3-walks/c104w08r5d_20261218T204954Z): B01 PASS; B02 FAIL, B03 FAIL, B04 FAIL (MVP cell "?" after 25 min), B05, B06 FAIL. Root cause: 403 POST /api/inspire/implement/create-schema, the wizard Build step refused with "You cannot create schemas in amrali_wwi" (screenshot B02_wizard_desktop_light.png). The walker identity inspire_test_nonadmin had no CREATE SCHEMA on the wizard output catalog amrali_wwi. Not a product defect: the product refused as designed (app/backend/lib/routePolicy.js:170, SEC-04, person own sign-in decides). Shots B01..B04 downloaded.
Fix (environment grant, mine to run): GRANT CREATE SCHEMA, USE CATALOG on amrali_wwi to inspire_test_nonadmin (e02e9294-5393-4c50-9981-495d2b920535); revoke at D-33 cleanup. No active run of the App service principal at resubmit.
REQ-1229 desktop rerun submitted: mvp.mjs run 962192327674061 (folder c98-c104w08r3-walks/c104w08r6a_20261218T212708Z). Laptop 1280x800 not submitted yet: a Build MVP changes the session, so it runs after the desktop run ends.
Extra D-33 items: grant CREATE SCHEMA to inspire_test_nonadmin on amrali_wwi (revoke), folders c104w08r5d_*, c104w08r6a_*, and any MVP assets the walk builds.

WAITING 962192327674061 my-gcp when it ends: fetch c104w08r6a_20261218T212708Z from c98-c104w08r3-walks (download shots), record REQ-1229 desktop; then submit mvp.mjs --session 1797624786326567428 --vp laptop (python3 -I submit_walk.py --profile my-gcp --app https://inspire-c98-c104w08-8259555029405006.gcp.databricksapps.com --base /Workspace/Users/amr.ali@databricks.com/c98-c104w08r3-walks mvp.mjs c104w08r6b -- --session 1797624786326567428 --vp laptop), record it, download all shots, then D-33 cleanup (App inspire-c98-c104w08, schema c98_wk8_data.c98_c104w08r2_fx, walk folders c98-c104w08r2-walks and c98-c104w08r3-walks, installer objects in amrali_wwi, the CREATE SCHEMA grant, run 335112778591608)
