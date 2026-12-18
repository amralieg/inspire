# c104w23 result (REQ-1237, REQ-1254, REQ-1267, REQ-1269, REQ-1283)

Build: dry-run v1.6.2-rc.8 of origin/dev 522a48c5c, assets copied from a peer's cache, leak scan 0 hits. Installed once on scratch App inspire-c98-c104w23 (my-gcp), catalog schema in c98_wk8_inst, workspace folder c98c104w23.
Installer run 193754198409799 on my-gcp started 19:57Z, still RUNNING at 20:03Z. Local drive_install.py (work folder ~/c98w/c104w23/it, log install.log, done.txt on finish) may be gone after a stop.

Created so far (D-33 cleanup owed): App inspire-c98-c104w23, workspace folder /Users/amr.ali@databricks.com/c98c104w23, schema from the install, installer job run.
Prior builder verdicts on origin/dev: 1237 no UI (c37bRunCheck 9/9), 1254 not a repo item (amr-asks.sh), 1267 duplicate of REQ-800 status line, 1269 duplicate of REQ-1404, 1283 fixed by 500496db0 + 000b9d826 (test w68bAccessSweepLakebase).

## Continuation c104w23r1 (my-gcp, App https://inspire-c98-c104w23-8259555029405006.gcp.databricksapps.com, build v1.6.2-rc.8 dry-run of origin/dev 522a48c5c)
Installer run 193754198409799 TERMINATED:SUCCESS; App inspire-c98-c104w23 RUNNING / compute ACTIVE. Served assets index-BWby2VSo.js and index-BHxzpTyg.css. Every walk row below: viewports 1440x900 and 1280x800, 0 console errors, 0 page errors, 0 4xx/5xx; screenshots shots/<id>_desktop.png and _laptop.png in each run's workspace folder (serverless walks, my-gcp).
SETUP-SKIP PASS setup wizard skipped: /api/defaults envSkipsSetupWizard=true, no Setup Wizard text on home, both viewports; walk run 280486270669940 (walkSetupSkipped.mjs)
REQ-1283 PASS installed build GET /api/inspire/implement/lakebase answers 200 state=available with no permissions payload and no scope refusal, both viewports; walk run 732890861934853 (new walk1283.mjs). Caveat: the walk identity is a service principal, not a non-admin person; the non-admin 403/scope matrix is covered by test w68bAccessSweepLakebase (on dev via 84967f117), not re-run on the build
REQ-1237 PASS installed build POST /api/run/check on scope system.information_schema answered 200 with permissions array after 4 calls (first pending, then settled) in 42.5 s and 43.4 s, both under the 50 s limit but close to it; walk run 549009413455004 (new walk1237.mjs). Local c37bRunCheck not run (no node_modules on the worker; proof is the serverless run)
REQ-1254 PASS no product surface: ledger row is a status line about amr-asks.sh, nothing in the App; installed App up with the walks above and no errors; no commit names it on origin/dev
REQ-1267 PASS no product surface: duplicate of REQ-800 (lifecycle lane 5d86e23fb on dev); installed App check as for SETUP-SKIP
REQ-1269 PASS no product surface: duplicate of REQ-1404 (walked DONE, 72ef54d30 on dev); installed App check as for SETUP-SKIP
D-33 cleanup: App inspire-c98-c104w23 deleted (compute DELETING, status UNAVAILABLE at 20:2xZ); workspace folders c98c104w23 and c98c104w23r1 (walk scripts, results, screenshots) deleted; walk jobs were one-time submit runs, no job objects remain; no alert, dashboard or Genie space created. Not deleted: the install schema c98_wk8_inst._inspire is shared by other builders' installs and cannot be told apart as mine, so it is left (dropping it could destroy their work). Local folder ~/c98w/c104w23r1 kept until the coordinator reads this.
DONE a748c050d
