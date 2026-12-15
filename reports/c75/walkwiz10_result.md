Base scratch/c81_walkwiz8 merged with origin/dev 1cd29617e5 (build commit e31ff365ab, version v1.6.2). No product code changed. Built assets and release locally (PyPI and npm via the internal proxies), uploaded to my-adp, installed offline (local_files=1) with the workspace installer.
INSTALL PASS install run id 72670906865642 (TERMINATED SUCCESS) on my-adp; App inspire-c81-walkwiz9 RUNNING/ACTIVE; App URL https://inspire-c81-walkwiz9-7405617889454112.12.azure.databricksapps.com; build commit e31ff365ab; no job of the new service principal existed before install (new App)
GRANTS PASS SP feceadac-312c-4dba-88be-715ed8617a1b on catalog vibe_dryrun_smoke_v2: USE CATALOG, USE SCHEMA, SELECT, READ METADATA granted, then SHOW GRANTS returned:
  feceadac-312c-4dba-88be-715ed8617a1b | SELECT | CATALOG | vibe_dryrun_smoke_v2
  feceadac-312c-4dba-88be-715ed8617a1b | READ METADATA | CATALOG | vibe_dryrun_smoke_v2
  feceadac-312c-4dba-88be-715ed8617a1b | CREATE SCHEMA | CATALOG | vibe_dryrun_smoke_v2
  feceadac-312c-4dba-88be-715ed8617a1b | BROWSE | CATALOG | vibe_dryrun_smoke_v2
  feceadac-312c-4dba-88be-715ed8617a1b | USE CATALOG | CATALOG | vibe_dryrun_smoke_v2
  feceadac-312c-4dba-88be-715ed8617a1b | USE SCHEMA | CATALOG | vibe_dryrun_smoke_v2
WALKWIZ9-RED-ROW CLASSIFIED run 681686192522871 had no red row: the walk crashed before row one with "TypeError: Invalid URL ... input: 'inspire-c81-walkwiz9'" (walklib.mjs openContext, journey.mjs cellLoop). WALK_APP held the App name, not its https URL. Classification: walk script/invocation fault, not a product defect (no screenshot exists; no page was opened). Fix: walkapp.mjs normalizeApp rejects a non-https WALK_APP up front with the fix named; fail-first test app/scripts/live_walk/test/walkapp.test.mjs (4 tests, import failed before the helper existed, 4 pass after). Closing grep: WALK_APP is read only in walklib.mjs (APP) and walk_job.py (env pass-through).
WIZ-SKIP PASS wizard skipped, defaults endpoint fetched by the walk browser session (probewiz10.mjs, page.evaluate fetch('/api/defaults') under the walk SP bearer, not a PAT): run 762027545804695 on my-adp, both 1440x900 and 1280x800: status 200, agentVersion v1.6.2, warehouseId and inspireDatabase set, autoSetup true, home shows "Get Started" and no setup wizard, 0 console errors, 0 4xx/5xx. Shots reports/c75/walkwiz10_shots/WIZ_SKIP_desktop.png, WIZ_SKIP_laptop.png. Note: canManage is false for the walk SP (expected, it is not an App manager).
J01_home PASS desktop/light run 576055159793157 (journey --phase start, App build e31ff365ab), shot J01_home_desktop_light.png in the run folder
J02_getstarted PASS desktop/light same run, clicked Get Started
W01_start PASS desktop/light same run, clicked Start New Discovery
W02_path PASS desktop/light same run, clicked Let me choose
W03_data FAIL desktop/light same run: "locator.evaluate: Timeout 20000ms exceeded"; screenshot W03_data_desktop_light.png shows b4_sales expanded with pre_order and price_list ticked, b4_customer collapsed. RED ROW CLASSIFIED: walk script fault, not a product defect. journey.mjs expanded only the schema of the first table, so b4_customer.profile was never in the tree. Fix: walktables.mjs treeNodes (every catalog and schema), fail-first test test/walktables.test.mjs (3 tests); journey.mjs uses it. Closing grep: the only CAT/SCH single-schema expand was in journey.mjs W03 (removed). Resubmitted as run 180630532903750.
J01_home PASS desktop 1440x900 run 180630532903750 (journey --phase start, resubmitted, TERMINATED SUCCESS), shots in /Workspace/Users/amr.ali@databricks.com/inspire_install/c81_walkwiz9/walk/walkwiz10b_20261215T111257Z/shots; same run for every row below, 0 console errors, 0 4xx/5xx
J02_getstarted PASS desktop 1440x900 clicked Get Started
W01_start PASS desktop 1440x900 clicked Start New Discovery
W02_path PASS desktop 1440x900 clicked Let me choose
W03_data PASS desktop 1440x900 expanded b4_sales and b4_customer, ticked pre_order, price_list, profile (walk fix)
W04_classify PASS desktop 1440x900 Next to Classify
W05_links PASS desktop 1440x900 Next to Links
W06_filters PASS desktop 1440x900 Next to Filters
W07_domains PASS desktop 1440x900 Next to Domains
W08_review PASS desktop 1440x900 Next to Review & start
W09_launch PASS desktop 1440x900 launched Discover: session 1797333296383503462, job run 654939168579914 (RUNNING on my-adp when written)
M01_monitor PASS desktop 1440x900 Monitor of the launched run watched 2 min
NOT RUN (1280x800): the journey start phase runs one viewport per call (--vp); the 1280x800 wizard walk, the review phase (--phase review --session 1797333296383503462 --wait) and the READ METADATA wizard gate rows (walkwiz6_build.mjs, WIZ-B01..B13) wait for Discover run 654939168579914 to finish (REQ-1088, no wait over 5 min). Not being worked on: Genie/MVP build rows.
CLEANUP KEPT (D-33, run still WAITING): App inspire-c81-walkwiz9, workspace folder inspire_install/c81_walkwiz9, volume files vibe_dryrun_smoke_v2._install.logs/c81_walkwiz9 (358 MB tar). No App, job, alert, dashboard or Genie space was created by this builder beyond the App and the serverless walk runs (762027545804695, 576055159793157, 180630532903750).
Code: +app/scripts/live_walk/walkapp.mjs, walktables.mjs, probewiz10.mjs, test/walkapp.test.mjs, test/walktables.test.mjs; journey.mjs and walklib.mjs edited (about 60 lines added, 6 removed, src and tests).
WAITING 654939168579914 when the Discover run ends: journey.mjs --phase review --session 1797333296383503462 --wait (desktop, then --vp laptop), then walkwiz6_build.mjs for WIZ-B01..B13, then CLEANUP (D-33)
