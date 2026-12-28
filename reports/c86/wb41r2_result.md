# wb41 walk proof (REQ-552 554 561 563 564 566)
Build: dev d3e8b1a94, dry-run v1.6.2-rc.9-dry, scratch App inspire-c98-wb41 on my-aws (my-gcp refused install: "Workspace has reached the maximum limit of 100 apps", installer run 126162465698385), install run 598426693129331 SUCCESS, App https://inspire-c98-wb41-7474654331476930.aws.databricksapps.com RUNNING.
Fixture: amr_ali_cat.c89_walk445g_data (same catalog as install; D-47 deviation, no other writable fixture catalog found on my-aws).
Builder results (all 0 src lines; REQ-552 closed as duplicate of REQ-780, ROI box removed; others NOT-WALKABLE without a completed run; yreq552/563 DONE shas not ancestors of dev).
Created for cleanup (D-33): App inspire-c98-wb41, workspace folders /Users/amr.ali@databricks.com/c98wb41 and c98wb41walks, installer/walk jobs, grants to App SP dbacbdb5 on amr_ali_cat.
REQ-552 BLOCKED d3e8b1a94 674163048644197 none no completed Inspire run yet; docs rows need a discovery session
REQ-554 BLOCKED d3e8b1a94 674163048644197 none no run yet
REQ-561 BLOCKED d3e8b1a94 674163048644197 none no run yet
REQ-563 BLOCKED d3e8b1a94 674163048644197 none no run yet
REQ-564 BLOCKED d3e8b1a94 674163048644197 none no run yet
REQ-566 BLOCKED d3e8b1a94 674163048644197 none no run yet
wb41r1: journey start walk 674163048644197 SUCCESS on my-aws (13 rows PASS, 0 console errors), session 1797670354208176981, Discover run 1075455913423917 launched 08:53Z and still RUNNING at 08:59Z (state RUNNING).
wb41r2: docs walk journey_docs.mjs submitted on my-aws, session 1797670354208176981, results folder /Workspace/Users/amr.ali@databricks.com/c98wb41walks/wb41r2_20261219T090728Z. Row builders' results read: 552 duplicate of 780, 554/561/563/564/566 code on dev with unit tests passing, live check needs the generated documents.
WAITING 584858012624111 my-aws when run is TERMINATED: export results folder, read results.json, then row walks 552/554/561/563/564/566 (use the downloaded documents for 561/563/564/566, docs checks), then D-33 cleanup (App inspire-c98-wb41, folders c98wb41 and c98wb41walks, jobs, grants)
