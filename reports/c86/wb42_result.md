# wb42 result (REQ-572 REQ-574 REQ-579 REQ-580 REQ-585 REQ-586)
Setup: dev d3e8b1a94, dry-run build v1.6.2-rc.9 (work ~/c98w/wb42/work/v1.6.2-rc.9, settings ~/rcset_wb42.json, repo ~/c98w/wb42/repo), my-aws, scratch App inspire-c98-wb42, install schema in amr_ali_cat, workspace folder /Users/amr.ali@databricks.com/c98wb42.
Installer run 177557070737638 submitted 08:29Z (drive_install.py is still waiting on it in the background; its log is ~/c98w/wb42/it/install.log).
Next: when the run is SUCCESS, get the App URL, check no job of its service principal runs, then walk rows (572 vibe docs, 574 infographic/doc list/svg, 579 match boxes, 585 R9 n-of-N label) with submit_walk.py --base /Workspace/Users/amr.ali@databricks.com/walks; 580 and 586 have no screen (record per builder result plus fresh tests on dev). D-33 cleanup at the end.
WAITING 177557070737638 my-aws on SUCCESS read App URL from install.log / installer_out.txt and start the row walks
