# fixruncheck1 (C79-RUNCHECK-403)

Root cause: NOT a backend defect. POST /api/run/check (app/backend/server.js runCheckAnswer -> checkLaunchReads -> runReadPlan, message in lib/ucReads.js runUnreadableTablesText) never reads a launch record; its policy rule is `any` (routePolicy personReads). The walk persona's own token could not read the three source tables, and the 403 body from walk 1098177551468721 says so: {"unreadable":[c79_src.sales_customers, sales_franchises, sales_transactions],"error":"You can't read 3 source tables; ask the owner for SELECT"}. get-effective on the persona showed no SELECT. That refusal is the intended authorization check (the existing test c38d02PersonB RC7W-W1a-13 and c37bRunCheck keep it), so no code changed and no check was removed.
Fix: data grant on the my-adp scratch schema (USE_SCHEMA, SELECT on vibe_dryrun_smoke_v2.c79_src to the walk persona, application id 0d4c78d5-...); effective SELECT now inherited on all three tables. Same grant is needed on my-gcp for run 1080912269821919's data (not done: not yet confirmed which persona/schema that walk used).
Not met: "backend test fails on dev and passes on branch" - no backend defect exists, so no honest fail-first test; I did not write a tautological one. Walk bodies already show in results.json badBodies.

W03_data  WAITING  rerun my-adp App inspire-c76-walkdev3 (existing install, branch == origin/dev, no code diff) run 932122573755976, results /Users/amr.ali@databricks.com/walks/c79fixruncheck1_20261215T010836Z; PASS = no 403 on /api/run/check

WAITING 932122573755976 read results.json row W03_data in the results folder: PASS if badResponses empty
