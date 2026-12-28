# wb42r1 result (REQ-572 REQ-574 REQ-579 REQ-580 REQ-585 REQ-586)
Continues wb42 (its lines copied below). Installer run 177557070737638 SUCCESS on my-aws (08:35Z): dev d3e8b1a94, dry-run build v1.6.2-rc.9, App https://inspire-c98-wb42-7474654331476930.aws.databricksapps.com RUNNING, no job of its service principal active.
Created for cleanup (D-33): App inspire-c98-wb42, folder /Users/amr.ali@databricks.com/c98wb42 (incl. walks/), install schema in amr_ali_cat, fixture schema amr_ali_cat_02.c98_wb42_fx (customers, orders).
--- wb42 lines (verbatim) ---
Setup: dev d3e8b1a94, dry-run build v1.6.2-rc.9, my-aws, scratch App inspire-c98-wb42, installer run 177557070737638 submitted 08:29Z.
Fresh App has no session, so rows 572/574/579/585 need a Discover run first. Start walk (journey.mjs --phase start, tables amr_ali_cat_02.c98_wb42_fx.customers,orders, 1440x900) submitted on my-aws: run 1002659586720073, results /Workspace/Users/amr.ali@databricks.com/c98wb42/walks/wb42r1start_20261219T083924Z.
Next after SUCCESS: read the session id from results.json (meta.session), then on the finished discovery run walk620 --each-generate + journey_docs (572/574), svg574 (574), a Match run + Monitor boxes (579), n-of-N label from the start walk (585); 580 and 586 are NOT-WALKABLE (no screen), proof = builder results plus fresh dev tests. Then D-33 cleanup of the items listed above.
WAITING 1002659586720073 my-aws read results.json for the session id, then submit the document, SVG and match walks on that session
