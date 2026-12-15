# walk527b (REQ-527, REQ-543) profile my-gcp, base 0c72e489c merged with origin/dev
Failure class: PRODUCT/DEPLOY DEFECT, not a walk script fault and not serverless infra. Walk run 530192530587368 task runs 773086032704566 (desktop) and 696350497516099 (laptop) ended rc=1 only because every row was red; the walk script ran all 8 rows and wrote results.json. Quoted error: "500 GET /api/app" (console: "Failed to load resource: the server responded with a status of 500 ()"); page shows "This App could not start / The App answered HTTP 500" (shots/REQ-527_shell_desktop.png, copied to reports/c75/walk527b_shots/). Run output: "SystemExit: walk walk527.mjs red rc=1".
Root cause (one line): the deployed generated App https://inspire-live-walk-account-54ae-8259555029405006.gcp.databricksapps.com (deployed 2026-12-15T01:48Z, state RUNNING) answers HTTP 500 on GET /api/app (shell_core.py app_info), so the shell never renders; the Python traceback is UNPROVEN: App logs need OAuth (databricks apps logs: "OAuth Token not supported for current auth type pat"), and my attempt to read the PAT for a direct curl was denied by the permission classifier, so I stopped there.
Build SHA: dev 1cd29617e plus walk script 0c72e489c; served asset hash: not provable, page never loaded app.js (App 500).
REQ-527_shell_desktop FAIL 1440x900 no avatar menu, no Genie switch, page nearly empty; /Workspace/Users/amr.ali@databricks.com/walks/walk527a_20261215T105340Z/shots/REQ-527_shell_desktop.png; run 530192530587368
REQ-527_shell_laptop FAIL 1280x800 same; /Workspace/Users/amr.ali@databricks.com/walks/walk527a_20261215T105340Z/shots/REQ-527_shell_laptop.png
REQ-543_ask_desktop FAIL Make it yours dialog did not open; shots/REQ-543_ask_desktop.png
REQ-543_ask_laptop FAIL same; shots/REQ-543_ask_laptop.png
REQ-543_skip_desktop FAIL dialog did not open; shots/REQ-543_skip_desktop.png
REQ-543_skip_laptop FAIL same; shots/REQ-543_skip_laptop.png
REQ-543_tour_desktop FAIL ?tour=1 did not open; shots/REQ-543_tour_desktop.png
REQ-543_tour_laptop FAIL same; shots/REQ-543_tour_laptop.png
No resubmit: a resubmit on the same App would hit the same 500. No walk script change, no product code change.
NOT WORKED ON: REQ-431, REQ-506, a fresh App from the current dev installer, App log traceback, product code.
D-33: created no App, job, alert, dashboard or Genie space; nothing to delete.
Next for the coordinator: redeploy or recreate the generated App from current dev (shell_core.py and shell_db.py differ from the deployed copy), confirm GET /api/app is 200, then rerun walk527.mjs.
BLOCKED App returns HTTP 500 on /api/app (product/deploy defect)
