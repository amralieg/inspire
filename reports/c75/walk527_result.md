# walk527 (REQ-527 generated App shell, REQ-543 Make it yours and tour) profile my-gcp
Build caveat: no generated App from the current-dev installer exists. The Inspire installer Apps (inspire-c80-walkdevhi etc.) host the Inspire UI, not the generated App shell that REQ-527/543 describe (app_shell). Walk target: generated App inspire-live-walk-account-54ae (my-gcp, deployed 2026-12-15T01:48Z, https://inspire-live-walk-account-54ae-8259555029405006.gcp.databricksapps.com), not created by this walk, not deleted. Its shell server files equal dev 1cd29617e except shell_core.py and shell_db.py (dev added a stdlib HTTP client, c1e269ad9/6dbc404f1, unrelated to UI); last dev change under app_shell/web/src is 2026-12-14 07:59, before that deploy, so the web source is the dev source (not hash-proven: dev commits no bundle, asset sha256 is printed by the walk).
No job of that App's service principal (client id f2ea7b4c...) was in the active-run list at submit time.
Walk script: app/scripts/live_walk/walk527.mjs (rows REQ-527_shell, REQ-543_ask, REQ-543_skip, REQ-543_tour; each at 1440x900 and 1280x800; screenshot per row; results.json; asset sha256 of /assets/app.js).
Run: 530192530587368 (submit_walk.py, serverless my-gcp), results folder /Workspace/Users/amr.ali@databricks.com/walks/walk527a_20261215T105340Z (results.json, shots/, walk.log).
REQ-527_shell WAITING run 530192530587368
REQ-543_ask WAITING run 530192530587368
REQ-543_skip WAITING run 530192530587368
REQ-543_tour WAITING run 530192530587368
NOT WORKED ON: REQ-431, REQ-506, a generated App built from the exact dev installer release, product code.
D-33: created no App, job, alert, dashboard or Genie space; the walk run is one job run, no persistent assets.
WAITING 530192530587368 when TERMINATED: databricks workspace export-dir the results folder, read results.json, fill each row PASS/FAIL (FAIL: classify walk script fault vs product defect with shots/), compare assetSha256 to a sha256 of a local dev web build if hash proof is needed, then end with DONE <sha>
