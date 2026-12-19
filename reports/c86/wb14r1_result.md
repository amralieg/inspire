# wb14r1 result (continues wb14; walk proof for REQ-1392 1397 1400 1403 1406 1408)
Dev sha under test: cbd61fded022cd130e55436895c0ed87e1d3419d. Build: dry-run v1.6.2-rc.8.
wb14 run 383253319377073 (my-aws) FAILED: installer task, inspire_setup.py:1473 step_create_app_and_find_sp: "Workspace 7474654331476930 has reached the maximum limit of 100 apps." Infrastructure quota; resubmitted once on my-uae (98/100 apps; my-gcp also 98, my-adp barred).
New scratch: profile my-uae, App inspire-c98-wb14r1, catalog inspire_walk_uae2_noacc (has no _inspire schema; installer creates _inspire there), folder /Users/amr.ali@databricks.com/c98wb14r1, warehouse 0ece1cdc84e98661. Settings ~/rcset_wb14r1.json, venv ~/c98w/wb14r1/venv.
Row notes from wb14: 1392/1397/1400/1403 are coordinator status notes (no UI screen: NOT-WALKABLE); 1406 needs live walk (first use case on Monitoring board [data-live-use-case] under 1200 s, both viewports); 1408 reason text not UI-triggerable (unit test proof on file).
D-33 to delete: App inspire-c98-wb14r1, schema inspire_walk_uae2_noacc._inspire, folder c98wb14r1, installer runs.
WAITING 350089052707859 my-uae installer job: when SUCCESS confirm App inspire-c98-wb14r1 RUNNING and asset hash, then walk REQ-1406 (journey.mjs via submit_walk.py, --base /Workspace/..., both viewports), record 1392/1397/1400/1403/1408 rows, D-33 cleanup
