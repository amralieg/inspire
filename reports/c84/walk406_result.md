Build: da5e41680 (fix/c85_fixruncheck403), installed through the workspace installer (offline, local release files; app zip rebuilt from da5e41680, assets tar from a prior v1.6.2 install with the app_shell asset swapped to this commit's pin) as App inspire-c85-walk406 on my-gcp, install run 725069664430750 TERMINATED SUCCESS, App RUNNING, deployment SUCCEEDED.
App URL: https://inspire-c85-walk406-8259555029405006.gcp.databricksapps.com
403 setup: scratch catalog c85_walk406_cat, schema sealed, tables orders and items; the walk identity (non-admin SP) has USE CATALOG + BROWSE only, no SELECT, so /api/run/check answers 403 with grants.
Walk: app/scripts/live_walk/walk406.mjs, serverless run 666549104916042 (my-gcp), results folder /Workspace/Users/amr.ali@databricks.com/walks_c85_walk406/walk406_20261215T172833Z (rows REQ-406 REQ-407 REQ-408 REQ-409 REQ-1285 at 1440x900 and 1280x800, shots REQ-<id>_*.png).
REQ-406 BLOCKED walk run 666549104916042 not finished within the time budget; no verdict yet
REQ-407 BLOCKED same run, no verdict yet
REQ-408 BLOCKED same run, no verdict yet
REQ-409 BLOCKED same run, no verdict yet
REQ-1285 BLOCKED same run, no verdict yet
D-33 cleanup still to do after the run (nothing deleted yet): App inspire-c85-walk406; catalog c85_walk406_cat (cascade); workspace folders /Workspace/Users/amr.ali@databricks.com/inspire-install-c85-walk406 and /Workspace/Users/amr.ali@databricks.com/walks_c85_walk406 (keep until results are read); jobs are one-time submit runs (none persistent); installer-created assets and job of the App if any.
WAITING 666549104916042 export the results folder, read results.json and shots, write a PASS/FAIL line per row, then run the D-33 cleanup above
