# q788r2 result (REQ-788)
REQ-788 PASS-PENDING-WALK origin/dev 9510676c2: step 1 of Start New Discovery already asks Business Name first (StartWizard.jsx stepsOf: Start then Path; LaunchPage.jsx nameField: Business Name, currency, "Load a saved profile (optional)"); landed earlier, recorded in ed9b47e65 (walk PASS run 279270055123085) with walk spec e142b1206 (app/scripts/live_walk/walkreq788.mjs). No src change, so no new fail-first test; lines added/removed: src 0 / 0, tests 0 / 0.
Live proof in progress: dry-run release v1.6.2-rc.9 built from origin/dev 9510676c2 (leak scan 0 hits), installer run 729107143575699 on my-gcp into scratch App inspire-c98-q788 (catalog amrali_cat, workspace folder /Users/amr.ali@databricks.com/c98q788/v1.6.2-rc.9). Settings file ~/rcset_q788.json (not in git).
Next: when the run is SUCCESS, confirm no job of the App's service principal is running, then walk walkreq788.mjs (submit_walk.py, --base /Workspace/..., '--' before the script args) at 1440x900 and 1280x800 with one screenshot each, then delete App inspire-c98-q788 (D-33) and list it.
Installer run 729107143575699 on my-gcp: TERMINATED SUCCESS. App inspire-c98-q788 RUNNING (v1.6.2-rc.9 dry-run build of origin/dev 9510676c2); no job of its service principal was running at submit time.
Walk submitted: run 983803384859739 on my-gcp (walkreq788.mjs, results in /Workspace/Users/amr.ali@databricks.com/c98q788/q788r1_20261219T060106Z). Viewports and screenshots come from the walk; not yet read.
Owed after the walk: record REQ-788 PASS/FAIL with the screenshots, delete App inspire-c98-q788 (D-33), list it, then DONE.
REQ-788 PASS 9510676c2 (v1.6.2-rc.9 dry-run build of origin/dev): walk run 983803384859739 on my-gcp, walkreq788.mjs, App https://inspire-c98-q788-8259555029405006.gcp.databricksapps.com. Step 1 of Start New Discovery shows Business Name first, then currency, then optional saved profile.
REQ-788_desktop PASS 1440x900: 0 failures, 0 console errors, 0 page errors, no 4xx/5xx; screenshot reports/c86/shots/REQ-788_desktop.png
REQ-788_laptop PASS 1280x800: 0 failures, 0 console errors, 0 page errors, no 4xx/5xx; screenshot reports/c86/shots/REQ-788_laptop.png
Not separately verified: served asset hash vs build hash (not printed by the walk output); build came from the dry-run release of 9510676c2.
D-33: App inspire-c98-q788 deleted on my-gcp (databricks apps get: does not exist or is deleted). No jobs, alerts, dashboards or Genie spaces created by this builder. Run artifacts remain in the workspace results folder (not deleted).
Lines added/removed: src 0 / 0, tests 0 / 0 (row already satisfied on dev).
DONE f1a461e60
