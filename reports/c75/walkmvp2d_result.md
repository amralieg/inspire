# walkmvp2 result
Build: dev 216e52f09 as v1.6.2-rc.1 (the walkmvp4 build, reused from its work folder; nothing published). Scratch App inspire-c80-walkmvp2 on my-adp, installer run 64251809044482 SUCCESS, App RUNNING, URL https://inspire-c80-walkmvp2-7405617889454112.12.azure.databricksapps.com. Served asset hash check is part of the walk (assets seen by the start walk: index-CJWa6a3o.js, index-DW2VG1eW.css).
Grants: USE CATALOG and READ METADATA on catalog vibe_dryrun_smoke_v2, USE SCHEMA, SELECT and READ METADATA on schema vibe_dryrun_smoke_v2.c79_src to the App service principal (both statements SUCCEEDED).
Neutral source: vibe_dryrun_smoke_v2.c79_src (sales_customers, sales_franchises, sales_transactions).
Start walk (journey.mjs --phase start) run 255832940309392 SUCCESS: J01, J02, W01-W09, M01 all PASS, no console errors or 4xx/5xx. Results folder /Workspace/Users/amr.ali@databricks.com/walks/mvp2start_20261215T013434Z. Session 179729886631891827, Discover job run 365564213433074, launched 2026-12-15T01:41Z.
Not worked on: no Genie-on-MVP walk script exists in app/scripts/live_walk yet (journey.mjs has Build MVP rows only); it must be written for the six rows (two viewports, forced Genie-off for REQ-044).
Next: when Discover run 365564213433074 ends, run journey.mjs --phase review --session 179729886631891827 (pick a use case), Build MVP (run id to be recorded), publish, then walk the six Genie rows.
# walkmvp2c continuation (builder c80, resumed from the c80 walkmvp2 branch)
Discover run 365564213433074 SUCCESS (session 179729886631891827). Only use case: Merge Duplicate Customer Records (Entity Matching).
Build MVP walk runs (my-adp, serverless, journey buildmvp_c80.mjs): 1002739448766434 (wizard went 3-step, no App yet, stopped at Next), 323432969940514 (Build button disabled), 472108396482866 (disabled: preflight app_access ok=false: 'go/inspire cannot manage Serverless Starter Warehouse'), 488460005608645 SUCCESS: clicked 'All Good, Build it Now', POST /api/inspire/implement/submit 202 launch_id 2cbbf755-e3dc-4baf-9b6a-bc9f39b44cb8, no console error, no 4xx/5xx.
Fix of my own set-up: GRANT CAN_MANAGE on the Serverless Starter Warehouse to the App service principal 0a4c5626-3478-406c-8535-bc4fd8448d02 (permissions API call, listed in the ACL afterwards).
MVP build job run 353528125705797 (go/inspire - MVP - AI002UC001 Merge Duplicate Customer Records - v1, started 09:45Z, RUNNING at write time).
ISSUE (proposed Low, evidence): Build wizard on a fresh App shows 'Needs access go/inspire does not have on the SQL warehouse' on step 2 (App with Genie) and a disabled final button until CAN MANAGE is granted on the warehouse; the installer did not grant it (walk run 472108396482866 preflight app_access).
# walkmvp2d continuation (builder c81)
MVP build job 353528125705797 SUCCESS (10:45Z, ready_with_warnings); generated App inspire-live-walk-customer (https://inspire-live-walk-customer-7405617889454112.12.azure.databricksapps.com), GET /api/app 200 (C80-MVPAPP-500 not hit). New walk script app/scripts/live_walk/walkgenie.mjs (no product code).
Walk run 1 (my-adp) 470766710219126, results /Workspace/Users/amr.ali@databricks.com/walks/mvp2d_genie_20261215T111905Z; run 2 258468374528583 pending.
REQ-043 PASS desktop+laptop run 470766710219126: Ask Genie on, 3 questions answered each viewport; shots REQ-043_desktop.png REQ-043_laptop.png
REQ-029 PASS desktop+laptop run 470766710219126: 'Fix this: mark the first record as done' -> option/confirm card shown, nothing saved; shots REQ-029_*.png
REQ-030 PASS desktop+laptop run 470766710219126: clicked last next-step chip (2 on desktop, 3 on laptop), page URL changed; shots REQ-030_*.png
REQ-044 PASS desktop+laptop run 470766710219126: payload rewritten to Genie off with a UUID, path and traceback in the note; page showed 'Genie off: space failed in' with no UUID/path/traceback. Caveat: the question input stayed enabled (agent mode); shots REQ-044_*.png
REQ-028 PENDING run 2 (run 1: FAIL, the list question returned no table because every record shows $0 value at stake; question changed)
REQ-053 PENDING run 2 (run 1: FAIL, no table header seen in any answer)
WAITING 258468374528583 read results.json in /Workspace/Users/amr.ali@databricks.com/walks/mvp2d_genie2_20261215T114841Z, record REQ-028 and REQ-053, then delete App inspire-live-walk-customer (D-33)
