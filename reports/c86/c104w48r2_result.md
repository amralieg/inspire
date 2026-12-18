# c104w48 result (REQ-592, REQ-635, REQ-767, REQ-590)

Branch scratch/c98_c104w48 from origin/dev 01c6a9641.

## On origin/dev already (no code change needed so far)
REQ-592 PASS-PENDING-WALK dev has agent cache (app/agent/tests/unit/c40_prompt_cache_test.py, 25f2a0495, f1554dc01), backend cache figures (app/backend/lib/runPlans.js sessionCache) and the "Prompt cache: N% cached · $ saved" line (app/frontend/src/lib/runPlanClient.js promptCacheText, MonitorPage.jsx, RunsPage.jsx). Live walk needs a session with ledger rows.
REQ-635 PASS-PENDING-WALK dev has 626a72036, d078750b9, a7248de79: app/frontend/public/THIRD_PARTY_NOTICES.txt, generator app/frontend/scripts/thirdPartyNotices.mjs, test app/frontend/test/thirdPartyNotices.test.mjs; fpdf2 only in the ledger text. Walk: served /THIRD_PARTY_NOTICES.txt.
REQ-767 ledger-only row ("note all matching work to your ledger"): row present in app/docs/requirements/ledger.md listing RC7W-W2-01/02/04, T-MATCH-100/ACC-01, briefs c33_match3..6. No UI surface.
REQ-590 PASS-PENDING-WALK dev has f99de2c25 (firstUseCaseAt in app/backend/lib/runSummary.js, server.js step-results first_use_case_at, runSummary.test.js). Walk: step-results of a session returns first_use_case_at.

## Install (my-gcp, scratch App inspire-c98-c104w48)
Dry-run release v1.6.2-rc.7-dry built from 01c6a9641 (leak scan 0 hits, nothing published). Installer run 18293458096947 submitted 21:30Z, still RUNNING at 21:35Z.
Local state (inspire-w13): settings ~/rcset_c104w48.json, work /home/amr.ali/c98w/c104w48/work, walk script app/scripts/live_walk/walkc104w48.mjs (rows 635, 592).

## D-33 cleanup list (to delete before DONE)
App inspire-c98-c104w48; workspace folder /Users/<me>/c98c104w48; installer job and any schema the installer created in amrali_wwi.

Lines added/removed: src 0/0, tests 0/0 (walk script +37/0).

## c104w48r1 rows
Installer run 18293458096947 TERMINATED:SUCCESS on my-gcp; App inspire-c98-c104w48 RUNNING (deployment SUCCEEDED), build v1.6.2-rc.7-dry from 01c6a9641, URL https://inspire-c98-c104w48-8259555029405006.gcp.databricksapps.com
REQ-635 PASS walk run 323408075807727 (my-gcp), build v1.6.2-rc.7-dry/01c6a9641, App URL above; fetched /THIRD_PARTY_NOTICES.txt from the App origin (status 200, >2000 chars, lists exceljs with licence, no fpdf2), 1440x900 and 1280x800, 0 console errors, 0 4xx/5xx, shots REQ-635_desktop.png and REQ-635_laptop.png. (First run 16491067453748 was a harness FAIL: page.goto on a .txt starts a download; walk now fetches in-page.)
REQ-592 PENDING needs a session: journey start run 45463719559271 (my-gcp) launches discovery on amrali_cat_02.pricing (condition, condition_item, price_agreement); results folder /Workspace/Users/amr.ali@databricks.com/c98c104w48/c104w48r1_20261218T215123Z (meta.session in results.json).
REQ-592 PASS walk run 872583847481110 (my-gcp), build v1.6.2-rc.7-dry/01c6a9641, App URL above, session 1797630837832686570 from discovery run 45463719559271; [data-prompt-cache] line shows 'Prompt cache: N% cached' and 'saved' at 1440x900 and 1280x800, 0 console errors, 0 4xx/5xx, shots REQ-592_desktop.png and REQ-592_laptop.png.
REQ-590 PASS walk run 39283249173989 (my-gcp), build v1.6.2-rc.7-dry/01c6a9641, App URL above, session 1797630837832686570; in-page GET /api/inspire/step-results returned 200 with results.first_use_case_at a valid timestamp, 1440x900 and 1280x800, 0 console errors, 0 4xx/5xx, shots REQ-590_desktop.png and REQ-590_laptop.png. (Earlier runs 404447415908812 and 1066178401142041 FAILed on the walk script: wrong field level, then listening for a call the monitor page does not make; script fixed, no app code change.)
REQ-767 PASS ledger-only row (no UI surface): app/docs/requirements/ledger.md line 1081 holds REQ-767 with Amr's verbatim ask and the parked match work (RC7W-W2-01/02/04/05, T-MATCH-100/ACC-01, briefs c33_match3..6, merged c33_match1 a5f2f653b).
D-33 cleanup: deleted App inspire-c98-c104w48 (state DELETING on my-gcp) and workspace folder /Users/amr.ali@databricks.com/c98c104w48 (all run folders and shots); no installer job remained. NOT dropped: the discovery session rows in the shared amrali_wwi._inspire schema (shared with other apps, not mine to drop; skipped, listed for Amr).
Lines added/removed: src 0/0, tests 0/0 (walk script walkc104w48.mjs +55/-0 in total across c104w48 to c104w48r2).
DONE 0425d5be9
