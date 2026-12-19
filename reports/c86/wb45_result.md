# wb45 result (REQ-594e REQ-594j REQ-594k REQ-595 REQ-595a REQ-595c)
Build: dry-run v1.6.2-rc.8 of origin/dev d3e8b1a94, installed through the workspace installer (run 351277985950478 SUCCESS) as scratch App inspire-c98-wb45 on my-uae, https://inspire-c98-wb45-3642885996758754.14.azure.databricksapps.com
Fixture: schema amrali_wwi.c98_wb45_src (4 tables, copied from an existing scratch fixture), grants to the App SP and walk SP at schema level.
Step 1 (discovery, journey start) is walk run 283333262775211 on my-uae, results folder /Workspace/Users/amr.ali@databricks.com/c98wb45walks/wb45_20261219T084143Z.
Walk script for the rows: app/scripts/live_walk/walkwb45.mjs (--row 594k|595a|594e). 595, 595c need a failed build card (no on-demand trigger): handled after the discovery.
Created for D-33 cleanup: App inspire-c98-wb45, schemas amrali_wwi.c98_wb45_src and wgen2_scratch.c98_wb45_src, installer folder /Users/amr.ali@databricks.com/c98wb45, walk folder c98wb45walks, installer catalog schemas of the install.
WAITING 283333262775211 my-uae read the session id from results.json in the results folder, wait for the Discover run in the Monitor, then submit walkwb45.mjs for 594k, 595a, 594e with the SQL counts
