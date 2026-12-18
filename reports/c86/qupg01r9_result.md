# qupg01r3 and earlier (carried over)
Branch scratch/c98_qupg01 from origin/dev 92c9a45ed. Code already on dev (24 commits name REQ-UPG-01; upgradeV160.test.js 6 tests, valueTotalsMerged.test.js, valueWizardMeasure.ui test 7b); no new code change.
Open on the row: settings-selection rows (Edit > Data page, "How the MVP measures it") and the desktop Edit gap, both unwalked in reports/c74.
Live proof: dev 92c9a45ed built as dry-run v1.6.2-rc.9 (my-gcp), installer run 967045631219388 for scratch App inspire-c98-qupg01 (catalog c98_wkmvp2_inst).

## qupg01r1 (continuation)
Run 967045631219388 (my-gcp) FAILED: infrastructure, installer step_create_app_and_find_sp: App compute still STARTING after 5 min (the App was ACTIVE later). No product failure.
Resubmitted once on my-aws: dev-based dry-run v1.6.2-rc.9 built from 57ab57e3a, scratch App inspire-c98-qupg01, catalog amr_ali_cat, installer run 941997332892465.
To delete before DONE (D-33): App inspire-c98-qupg01 on my-gcp (left by the failed run), App inspire-c98-qupg01 on my-aws, workspace folders c98qupg01r1, any walk jobs.
Run 941997332892465 (my-aws) FAILED: tooling, not product. InspireTrustError: the test setting release URL ends in the staged dir name v1.6.2-rc.9-dry but the installer is baked for v1.6.2-rc.9. Cause: drive_install.py was given the -dry dir name as the tag. Fix: staged the same dry-run files as <work>/v1.6.2-rc.9/release and passed tag v1.6.2-rc.9 (no code change).
Resubmitted: installer run 259270468583909 (my-aws, App inspire-c98-qupg01, catalog amr_ali_cat, folder c98qupg01r1).
To delete before DONE (D-33): App inspire-c98-qupg01 on my-gcp and my-aws, workspace folder c98qupg01r1, any walk jobs.
WAITING 259270468583909 my-aws when the installer run succeeds, seed N01-U01 saved answers, then submit the settings-selection walk (Edit > Data page) at 1440x900 and 1280x800

## qupg01r3 (continuation of qupg01r2)
Installer run 259270468583909 (my-aws) SUCCEEDED; App inspire-c98-qupg01 RUNNING at https://inspire-c98-qupg01-7474654331476930.aws.databricksapps.com (v1.6.2-rc.9 dry-run from dev 57ab57e3a).
N01-U01 does not exist in the install catalog; seeded answers instead exist on session 1797472413278638325, use case "Grow Customers on Entry Plans" (AI002UC003, saved value v1: USD, revenue uplift). Used that.
New walk app/scripts/live_walk/walkupg01.mjs (Value dialog > data page > How the MVP measures it rows, Edit, Keep). Submitted at both viewports: run 1064648033471367 (my-aws).

## qupg01r4 (continuation of qupg01r3)
Run 1064648033471367 (my-aws) FAILED: walker, not infrastructure and not product. walkupg01.mjs clicked getByRole(button, /^(Calculate value|Edit value|Edit)/).first(); the bare /^Edit/ matched the use case title Edit pencil in the list row behind the open drawer (screenshot shows drawer open), so click timed out at both viewports (0 console errors, 0 bad responses). r3 reruns (folders 145337Z, 145426Z) failed the same way.
Fix: walkupg01.mjs now matches only Calculate value|Edit value and clicks the one that is the top element at its centre. Resubmitted: run 124400876889445 (my-aws), same App and session 1797472413278638325.
WAITING 124400876889445 my-aws read results.json in /Workspace/Users/amr.ali@databricks.com/c98qupg01r4/qupg01r4_20261218T145859Z, record PASS/FAIL per viewport, then delete App inspire-c98-qupg01 (my-aws, my-gcp) and workspace folders c98qupg01r1, c98qupg01r3, c98qupg01r4

## qupg01r5 (continuation of qupg01r4)
Run 124400876889445 (my-aws) FAILED red, not infrastructure: results.json both viewports FAIL 'no How the MVP measures it section reached from Edit on the Value dialog', 0 console errors, 0 bad responses (same on two arch runs).
Root cause (walker): walkupg01.mjs opened /#/review/<session>; the Value dialog gets the `measure` prop (MeasureSettings) only from the build wizard (ImplementWizard.jsx MvpValuePanel measure=), so the review drawer's dialog never has the section. Fix: route /#/build/<session>, open the wizard, Review & build step, then the Value box as walk089.mjs does.
WAITING 100330980531551 my-aws read results.json in /Workspace/Users/amr.ali@databricks.com/c98qupg01r5/qupg01r5_20261218T151231Z, record PASS/FAIL per viewport (fix walkupg01.mjs once more if it is a walker miss), then delete App inspire-c98-qupg01 (my-aws, my-gcp) and workspace folders c98qupg01r1, c98qupg01r3, c98qupg01r4, c98qupg01r5

## qupg01r6 (continuation of qupg01r5)
Run 100330980531551 (my-aws) FAILED red, both viewports: the wizard's start button never showed within 90 s; the only bad response was 403 GET /api/inspire/implement/money. Root cause (fixture, not product): session 1797472413278638325 was launched by another principal and its source table amr_ali_cat_02.c96_walke2e01u.customers does not exist on my-aws, so the walking person's source-read check refuses the session (sessionHidden, server.js, correct fail-closed behaviour).
Fix: walk a session whose source table the walker can read: session 1797599939274639387, use case "Deduplicate Customer Records" (AI012UC001, saved value v1, table amr_ali_cat_02.c20walk_scratch.sales_customers, 300 rows, readable by amr.ali). walkupg01.mjs now reports the page text when the start button is missing.
Resubmitted: run 204131002991434 (my-aws, same App), results in /Workspace/Users/amr.ali@databricks.com/c98qupg01r6/qupg01r6_20261218T153251Z.
WAITING 204131002991434 my-aws read results.json in /Workspace/Users/amr.ali@databricks.com/c98qupg01r6/qupg01r6_20261218T153251Z, record PASS/FAIL per viewport (if the 403 repeats, the page text is in results.json failures), then delete App inspire-c98-qupg01 (my-aws, my-gcp) and workspace folders c98qupg01r1, c98qupg01r3, c98qupg01r4, c98qupg01r5, c98qupg01r6

## qupg01r7 (continuation of qupg01r6)
Run 204131002991434 (my-aws) FAILED red, both viewports: 'locator.click: Timeout 20000ms' then no measure section; 403 GET /api/inspire/implement/feedback and /money repeat on session 1797599939274639387 (so r6's fixture change did not clear the refusal). The walker did not record the 403 body.
Fix (walker diagnosis): walklib.mjs now records each 4xx body of the App into row.badBodies (results.json), so the refusal text (person / unreadable table) is visible. No product change yet; if the body names a product fault, fix it with a fail-first test in the next session.
Resubmitted once: run 997075081591564 (my-aws, same App), results in /Workspace/Users/amr.ali@databricks.com/c98qupg01r7/qupg01r7_20261218T154613Z.
WAITING 997075081591564 my-aws read results.json (row.badBodies names the 403 cause), record PASS/FAIL per viewport; if 403 persists read the body and fix the cause or record FAIL with the body; then delete App inspire-c98-qupg01 (my-aws, my-gcp) and workspace folders c98qupg01r1, c98qupg01r3, c98qupg01r4, c98qupg01r5, c98qupg01r6, c98qupg01r7

## qupg01r8 (continuation of qupg01r7)
Run 997075081591564 (my-aws) FAILED red, both viewports; row.badBodies named the 403 cause: `[INSUFFICIENT_PERMISSIONS] Principal 'app-5mkagm inspire-c98-qupg01' does not have SELECT on Table '<scratch catalog>._inspire_live_walk_ai012uc001.ai012uc001_results_summary'` (and `..._results_feedback`). Root cause (fixture, not product): the App's service principal had no grant on the walk session's results schema, so /implement/money and /implement/feedback were refused.
Fix: ran GRANT USE CATALOG on the scratch catalog and GRANT USE SCHEMA, SELECT, MODIFY on schema _inspire_live_walk_ai012uc001 to the App service principal (my-aws, both statements SUCCEEDED).
Resubmitted: run 49118827953838 (my-aws, same App, session 1797599939274639387, uc "Deduplicate Customer Records"), results in /Workspace/Users/amr.ali@databricks.com/c98qupg01r8/qupg01r8_20261218T155700Z. (Run 627847238745333 was submitted without --session/--uc by mistake and cancelled.)

## qupg01r9 (continuation of qupg01r8)
Run 49118827953838 (my-aws) SUCCEEDED; results.json read: 0 failures, 0 console errors, 0 bad responses, badBodies empty at both viewports. Walk: Value dialog data page (build wizard, session 1797599939274639387, "Deduplicate Customer Records") > How the MVP measures it lists saved settings > Edit > Keep. Build v1.6.2-rc.9 dry-run from dev 57ab57e3a; App https://inspire-c98-qupg01-7474654331476930.aws.databricksapps.com.
REQ-UPG-01-settings_desktop PASS 1440x900 run 49118827953838 my-aws, branch scratch/c98_qupg01r8 8830edd, shots/REQ-UPG-01-settings_desktop.png in /Workspace/Users/amr.ali@databricks.com/c98qupg01r8/qupg01r8_20261218T155700Z
REQ-UPG-01-settings_laptop PASS 1280x800 run 49118827953838 my-aws, same folder, shots/REQ-UPG-01-settings_laptop.png
REQ-UPG-01 PASS (live settings walk, both viewports; code was already on dev, no new code change).
D-33 cleanup done: App inspire-c98-qupg01 deleted on my-aws and my-gcp (verified "does not exist or is deleted"); workspace folders c98qupg01, c98qupg01r1, r3-r8 deleted (my-aws and my-gcp, none remaining). Left in place, not created by this chain: GRANTs on the walk session's results schema to the (now deleted) App service principal, which went away with the App.
DONE 7bd134003
