# c104w44 result (REQ-787, REQ-788, REQ-792)

Build: dry-run v1.6.2-rc.9 of branch scratch/c98_c104w44 at base 01c6a9641 (origin/dev head, no source change), installed once on a scratch App on my-gcp; installer run SUCCESS (run 168400253171129). Served asset hash index-BWby2VSo.js / index-BHxzpTyg.css. Setup wizard skipped: /api/defaults envSkipsSetupWizard=true, no Setup Wizard text, 0 console errors, 0 4xx/5xx (run 161172100262888, SETUP-SKIP PASS at 1440x900 and 1280x800).
Already on origin/dev, so no src change: REQ-787 by 1508b05d1 (app/agent/agent/inspire_lib.py, discover_time_budget_minutes and its skip logic removed, test w35_no_discover_budget_test.py); REQ-788 and REQ-792 by StartWizard.jsx stepsOf (Start then Path), LaunchPage.jsx nameField (Business Name, currency, optional profile) and df8f64606 / 33721a5bd.
Live walks on the installed App at 1440x900 and 1280x800, 0 console errors, 0 4xx/5xx, screenshots in reports/c86/c104w44_shots/<REQ>_<viewport>.png.

REQ-787 PASS no time budget text in wizard step 1 (Your business) or step 2 (Path) after typing a name and clicking Next; run 1040924476016257; shots REQ-787_1440x900.png, REQ-787_1280x800.png
REQ-788 PASS first page: Business Name is the first field and focused, currency below it, "Load a saved profile (optional)" after; pill 1 is Start; run 279270055123085; shots REQ-788_*
REQ-792 PASS step 1 "Your business" holds name, currency and profile marked (optional) with no danger/alert icon; Next after typing a name opens step 2 "What would you like to do?"; run 262272399138016; shots REQ-792_*

Lines added/removed: src 0 / 0; tests (walk scripts walkWizardFirst.mjs, walkreq787/788/792.mjs) +~80 / 0. Pre-push: noCompanyNames test 11 pass; notebook cmp ok; bundle leaves no diff; no UI change so no frontend build.

D-33 cleanup: deleted scratch App inspire-c98-c104w44 (state DELETING). Walks were one-off serverless runs (no jobs, alerts, dashboards or Genie spaces left). Not deleted: the shared catalog schema _inspire in the existing install catalog (installer-owned, not created by a wipe-able fixture) and the workspace folder with installer files and walk results; listed, not removed.
DONE e142b1206
