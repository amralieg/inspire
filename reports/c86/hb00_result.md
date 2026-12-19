# hb00 result (REQ-070, REQ-1414)
Build: origin/dev febd13410 (v1.6.2 dry-run release, tag label v1.6.2-rc.9, leak scan 0 hits), installed through the workspace installer (run 77179646701003 SUCCESS, 17:05Z) onto the existing App inspire-c98-c105r645 on my-gcp. databricks apps get: app RUNNING, compute ACTIVE, deployment SUCCEEDED 17:02:58Z. Served asset hash vs build: not yet compared (the walk records served assets).
Grants: App service principal got USE CATALOG, USE SCHEMA, SELECT, READ METADATA on scratch catalog c98_data1410g (fixture schema fx: orders, customers, payments, products).
REQ-070 NOT-WALKABLE no product surface (a suite-green row). dev CI run 50509848195 on febd13410 is pending (not green yet); no node suite submitted (CI hold). Not proven until that run concludes.
REQ-1414 NOT-YET-WALKED needs fresh discovery, then Build MVP, then the REQ-028 q1 + 2 questions walk. Discovery walk submitted: serverless run 607118289885020 (my-gcp), results /Workspace/Users/amr.ali@databricks.com/c98hb00/walks/hb00_20261219T170707Z.
Cleanup owed (D-33): no App created; walks' jobs and the generated MVP App/dashboard/Genie space to delete after the walks.
WAITING 607118289885020 my-gcp when it ends, read results.json for the session id; submit mvp.mjs (Build MVP, --uc), WAITING on that build; then walkgenie.mjs at both viewports, compare served hash, then DONE
