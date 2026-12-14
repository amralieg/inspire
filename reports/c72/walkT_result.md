# walkT result (my-aws, scratch App inspire-fw9-aws)
Build: dev d337aecc6, offline release v1.6.2-rc.9 built locally (package-for-workspace.sh app zip; assets tar reused with the 4 notebook assets app_shell, fx_averages, prompts, result_history regenerated from this commit's pins), installed through the root inspire_installer.py with local_files=1 (installer run 353306496069293 SUCCESS). App https://inspire-fw9-aws-7474654331476930.aws.databricksapps.com, agentVersion v1.6.2-rc.9. Data: amr_ali_cat.student_club (8 small tables); grants to the App SP only: CREATE SCHEMA, USE CATALOG, BROWSE on amr_ali_cat; USE SCHEMA, SELECT on student_club.
Install.wizard_skipped PASS /api/defaults autoSetup=true, isDatabricksApp=true, warehouse and inspire schema set, db_setup_complete=1, Get Started visible (walk run 272844505962990, shot walkT_shots/T01_install_desktop.png and T01_install_laptop.png, 1440x900 and 1280x800, 0 console errors, 0 4xx/5xx)
Install.asset_hash PASS served index-BMETRRNC.js = entry of frontend/dist/index.html inside the shipped inspire-app.zip (both viewports)
REQ-E2E-01 BLOCKED Discover launch walk (journey.mjs --phase start, 8 tables, run 281615598757906) still RUNNING after 30 min; Discover, MVP, App, dashboard, Genie and alert not reached
REQ-800 BLOCKED vibe feature and uninstall not reached (time budget 3600s used by the install and the launch walk)
C67-MVP-BUILD-FAIL BLOCKED not reached
C67-START-SYNC-ROUTES BLOCKED not reached (launch walk run 281615598757906 would show the start route; unread)
C66-C47004-CHIP BLOCKED not reached
REQ-634 BLOCKED not reached
REQ-C47-004 BLOCKED not reached
ISSUE Medium installer run 373430426703404 (dev d337aecc6, installer_setup.py:1679) stopped with "New Apps cannot read Build results in amr_ali_cat: <sp> holds no CREATE SCHEMA", although C71-INST-CREATESCHEMA says the installer grants it; I granted it by hand as the catalog owner.
ISSUE Medium installer run 348408066031871: default "All catalogs you can use" tries GRANT on every visible catalog and stops on the first PERMISSION_DENIED (no MANAGE on another catalog) instead of carrying on; worked around by passing the widget 99_advanced_data_catalogs_inspire_may_read=amr_ali_cat.
Left running: App inspire-fw9-aws (scratch, mine), Discover launch walk run 281615598757906. No generated App or MVP exists yet, so nothing to uninstall.
Not worked on: every row after Install; fixes; merge.
Next for the coordinator: when run 281615598757906 ends, export /Workspace/Users/amr.ali@databricks.com/walks/walkT_start_20261214T090432Z (results.json, session id on the JOURNEY_SESSION line of walk.log), then run journey.mjs --phase review --session <id> --wait; harness is in the walkT folder harness/ (walkT_s1.mjs added). Tables list: amr_ali_cat.student_club.{attendance,budget,event,expense,income,major,member,zip_code}.
C67-START-SYNC-ROUTES FAIL (harness, not product) first launch walk 281615598757906 never launched Discover: journey.mjs W02 clicked [data-wiz-path=discover] after Next, but the installed build shows the path buttons on the Start step, so Next stayed disabled and every later row timed out (shots/fail_W02..W07 in walk folder walkT_start_20261214T090432Z); the run was cancelled. Cause: harness journey.mjs lines ~65-77 out of date vs frontend/src/components/startWizard/StartWizard.jsx:110. One 401 POST /api/inspire/plan/advance seen at W07 (ISSUE Low, unexplained).
Relaunched start phase with the patched harness: run 420634767235701, walk folder walkT_start2_20261214T101309Z (cap 30 min).
Second launch walk 420634767235701 also FAIL at W02 (harness): after Next the step is 'Data: which data should Inspire use?' (no data-wiz-step=kind), then every row timed out; cancelled. Patched W02 to wait for that text and W03 to click 'Let me choose' without Next. Third launch: run 350180989630348, folder walkT_start3_20261214T111927Z.
WAITING 350180989630348
