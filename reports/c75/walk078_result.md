# walk078 (REQ-078 value everywhere, C75-VALUETOTALS-403)
Build: origin/dev c7841cd1b (release artifacts built by walk634n, tag stamped v1.6.2-rc.99, local_files install; assets copied server-side to my own install folder, sha unchanged).
Install target: NEW scratch App inspire-c80-walk078 on my-gcp (App did not exist, so no SP job can be running). Not inspire-c80-walk634n (its installer run 26356428670301 failed: App compute stayed STARTING 5 min) and not inspire-c79-walkmvp4.
Installer run 750577552460545 (serverless, my-gcp): App compute now ACTIVE, installer past the create-app step, still RUNNING after 5 min.
Rows (per screen Review, Build, Build next, use-case drawer; per viewport 1440x900, 1280x800; value/estimates and value/totals status): not started, need the installed App, defaults endpoint (wizard skipped), asset hash check, a finished Discover run.
Not worked on: product code, other walks.

D-33 cleanup: KEPT (still needed by this walk): App inspire-c80-walk078 (my-gcp), installer run 750577552460545, install folder c80_walk078_install (workspace user folder). DELETED: none yet (no alerts, dashboards or Genie spaces created). Whoever finishes the walk deletes the App and install folder after the last row and lists it here.
Update: installer run 750577552460545 SUCCESS; App inspire-c80-walk078 RUNNING. My PAT profile gets 401 from the App (Apps need OAuth), so the checks run through submit_walk.py (walk service principal). Time budget used up; no row walked.
WAITING 750577552460545 SUCCESS, next: submit_walk.py (--base /Workspace/...) matrix.mjs --session <finished Discover session> on https://inspire-c80-walk078-8259555029405006.gcp.databricksapps.com for defaults, asset hash, value/estimates and value/totals status, then Review, Build, Build next and drawer at 1440x900 and 1280x800; afterwards delete the App and c80_walk078_install (D-33).
