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
REQ-028 BLOCKED not yet walked: MVP build job 353528125705797 still running
REQ-029 BLOCKED not yet walked: same
REQ-030 BLOCKED not yet walked: same
REQ-043 BLOCKED not yet walked: same
REQ-044 BLOCKED not yet walked: same
REQ-053 BLOCKED not yet walked: same
WAITING 353528125705797 when the MVP job ends: find the new MVP App (databricks apps list), grant its service principal SELECT on vibe_dryrun_smoke_v2.c79_src and the results schema, then walk the six Genie rows at 1440x900 and 1280x800
