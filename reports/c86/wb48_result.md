# wb48 result (REQ-615 REQ-620 REQ-621 REQ-622 REQ-623 REQ-624)
Branch scratch/c98_wb48 from origin/dev d3e8b1a94. Build: dry-run v1.6.2-rc.9 of d3e8b1a94.
PROFILE CHANGE: my-gcp install failed, installer run 20502899773305 on my-gcp: "Create failed: Failed to create app inspire-c98-wb48. Workspace 8259555029405006 has reached the maximum limit of 100 apps." No other session's App was deleted. Reinstalled on my-aws (92 apps): installer run 594577795683876 SUCCESS, App https://inspire-c98-wb48-7474654331476930.aws.databricksapps.com RUNNING.
Fixture: amr_ali_cat_02.c98_wb48_fx (customers, orders, products), SELECT to account users. Walk folder /Workspace/Users/amr.ali@databricks.com/c98wb48/walks.
Created, to delete at the end (D-33): App inspire-c98-wb48 (my-aws), schema amr_ali_cat_02.c98_wb48_fx, install schema/folders under catalog amr_ali_cat and workspace folder c98wb48, walk jobs.
No row walked yet: all six need a finished Discover run with use cases.
WAITING 680947289041983 my-aws journey start walk (launches Discover); next: read results.json in the RESULTS folder for the session id, wait for Discover to finish, then run walk620.mjs --session <id> (REQ-620/621/623/624 dialog and files), the Excel check for REQ-622, and a SQL comparison of the use-case count; REQ-615 by the serverless walk itself.
