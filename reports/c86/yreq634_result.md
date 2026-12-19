# yreq634 result (REQ-634), profile my-aws, base origin/dev 327664c63
Step 1: dev has the walk634 test and script (f3ba17da7), and the MVP-build fix 3c4ca9387 is on dev; the earlier blocker (walk634yr1: MVP stayed "Build MVP", generated App deploy never succeeded) is NOT yet shown fixed live. No code change made yet.
INSTALL PASS: dry-run release v1.6.2-rc.9-dry from dev 327664c63, installer run 667713713092016 TERMINATED SUCCESS, scratch App inspire-c98-yreq634 RUNNING at https://inspire-c98-yreq634-7474654331476930.aws.databricksapps.com (SP 1d4e7f72-0379-4c57-afa9-a127513cadc2).
FIXTURE: schema amr_ali_cat.yreq634_fx (customers 300 rows, orders 1200 rows); App SP granted USE CATALOG, READ METADATA, USE SCHEMA, SELECT.
Discover start walk submitted: serverless run 79105814296686 (my-aws), results /Workspace/Users/amr.ali@databricks.com/walks/yreq634start_20261219T081210Z.
Next: read the session id from results.json; when Discover ends run mvp.mjs (Build MVP with Dashboard and Alert on), then walk634.mjs with --genapp/--dash/--genie/--alert at 1440x900 and 1280x800; then D-33 cleanup (App, schema yreq634_fx, dashboard, alert, Genie space, job folders).
WAITING 79105814296686 my-aws read results.json session id, then run mvp.mjs --session <id> for desktop and laptop
