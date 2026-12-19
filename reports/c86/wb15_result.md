# wb15 result (REQ-1414 REQ-1416 REQ-1417 REQ-1419 REQ-1437 REQ-1441)
Build: dry-run release v1.6.2-rc.9 of origin/dev d3e8b1a94, installing as scratch App inspire-c98-wb15 on my-uae (catalog inspire_walk_uae2, warehouse 0ece1cdc84e98661). Settings ~/rcset_wb15.json (not in git); work ~/c98w/wb15/it; installer run 890325898765016.
Plan: 1437/1417/1419 = walk1437.mjs (--db schema with no __inspire_ tables, --warehouse) at both viewports; 1441 = walk634.mjs --dash/--genie/--alert on a generated App; 1414 = MVP run page check + REQ-028 q1/q2; 1416 = walk445 R03/R04. 1414/1416/1441 need an MVP build (about 1 h).
NOT WORKED ON YET: all six rows.
D-33 owed: App inspire-c98-wb15, folder c98wb15, any schema/job created.
WAITING 890325898765016 my-uae when the installer run is TERMINATED SUCCESS, read the App URL from installer_out.txt, check the served asset hash, run walk1437.mjs via submit_walk.py (--base /Workspace/Users/amr.ali@databricks.com/walks, '--' before script args)
