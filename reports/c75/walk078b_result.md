# walk078b (REQ-078, REQ-1194): continuation of walk078
Build dev c7841cd1b; App inspire-c80-walk078 (https://inspire-c80-walk078-8259555029405006.gcp.databricksapps.com, my-gcp) RUNNING; no job of the App's service principal was running before launch.
GitHub clone rate limit delayed the start by ~12 min (no sibling clone to seed from). No product code changed; walk script app/scripts/live_walk/walk078.mjs added (commit 8940716db).
Walk run 124129247103015 (my-gcp, serverless), results folder /Workspace/Users/amr.ali@databricks.com/walks/walk078b_20261215T104826Z. Rows per viewport (1440x900, 1280x800): R01 defaults (wizard skipped), R02 asset hash = build, R03 session list, R04 value/estimates, R05 value/totals, R06 Review, R07 Build, R08 Build next, R09 drawer. Not yet read: no row has a PASS/FAIL.
Cleanup (D-33): KEPT App inspire-c80-walk078 and folder c80_walk078_install until rows are read; delete both after the last row.
WAITING 124129247103015 read results.json and shots in the results folder, write one PASS/FAIL line per row and viewport, then delete the App and c80_walk078_install
