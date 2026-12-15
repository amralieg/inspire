# walk634n (REQ-634 R01/R02, C80-MVPAPP-500 live proof)
Build: origin/dev c7841cd1b (contains 6dbc404f1 and c1e269ad9), release tag stamped v1.6.2-rc.99 (local build, installer INTERNET_BLOCKED = True, local_files = 1). Assets tar = v1.6.2-rc.6 assets with the four changed notebook assets (app_shell, fx_averages, prompts, result_history) replaced by dev's and their manifest sha256/size updated; release.py build passed its pinned-asset check. Local files: it/rel (inspire-app.zip 9384559 B, inspire-assets.tar 353843200 B, sha256 of the tar 1bc30c4f...).
Install target: NEW scratch App inspire-c80-walk634n on my-gcp (not inspire-w634-c76b: walk634m's build run 892028670954664 is using it right now and an install restarts the App). No job of a new App's service principal can be running (App did not exist). Install folder /Workspace/Users/amr.ali@databricks.com/c80_walk634n_install (assets split into 43 parts, joined by serverless run 778791481872017 SUCCESS, sha256 checked, parts deleted).
Installer run 26356428670301 (serverless notebook job, my-gcp) was still RUNNING after about 5 min.

Rows: R01 and R02 not started (need the installed App, then wizard-skipped proof, asset hash check, fresh MVP generation for the walk634k use case AI002UC002, then the generated App at 1440x900 and 1280x800).
Not worked on: dashboard filters (walk634l), alert (walk634m), product code.

WAITING 26356428670301 installer on my-gcp: when SUCCESS, confirm GET /api/inspire/defaults (setup wizard skipped) on https://inspire-c80-walk634n-8259555029405006.gcp.databricksapps.com, check served asset hash vs build, start the MVP generation for AI002UC002 from this App, then walk R01/R02 on the generated App.
