# c104w23 result (REQ-1237, REQ-1254, REQ-1267, REQ-1269, REQ-1283)

Build: dry-run v1.6.2-rc.8 of origin/dev 522a48c5c, assets copied from a peer's cache, leak scan 0 hits. Installed once on scratch App inspire-c98-c104w23 (my-gcp), catalog schema in c98_wk8_inst, workspace folder c98c104w23.
Installer run 193754198409799 on my-gcp started 19:57Z, still RUNNING at 20:03Z. Local drive_install.py (work folder ~/c98w/c104w23/it, log install.log, done.txt on finish) may be gone after a stop.

Created so far (D-33 cleanup owed): App inspire-c98-c104w23, workspace folder /Users/amr.ali@databricks.com/c98c104w23, schema from the install, installer job run.
Prior builder verdicts on origin/dev: 1237 no UI (c37bRunCheck 9/9), 1254 not a repo item (amr-asks.sh), 1267 duplicate of REQ-800 status line, 1269 duplicate of REQ-1404, 1283 fixed by 500496db0 + 000b9d826 (test w68bAccessSweepLakebase).

WAITING 193754198409799 my-gcp when the run ends: if install.log is gone, check the App inspire-c98-c104w23 is ACTIVE and the run succeeded; prove setup wizard skipped at 1440x900 and 1280x800; then per row check on the installed build (1283: run w68bAccessSweepLakebase scope-403 check vs the installed App's /api/inspire/implement/lakebase as non-admin if possible; 1237 c37bRunCheck; 1254/1267/1269 no product surface, record the check); write rows; D-33 delete App, folder, schema; DONE <sha>
