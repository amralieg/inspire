# wb87r2 result (continues wb87r1) (REQ-538 REQ-540 REQ-542 REQ-561 REQ-563)
Build: dry-run v1.6.2-rc.9 of origin/dev 484920d7a, my-gcp, scratch App inspire-c98-wb87, catalog c98_wk8_inst. Fixture tables: amrali_wwi.c98_c104w69_src.{customers,events,orders,products}.
Installer run 789009393192068 submitted 12:00:36Z on my-gcp.
Rows not yet walked: REQ-538 REQ-540 REQ-542 REQ-561 REQ-563.
Installer run 789009393192068 TERMINATED:SUCCESS on my-gcp; App inspire-c98-wb87 RUNNING, SP 182ef445 already holds USE CATALOG/USE SCHEMA/SELECT/READ METADATA on catalog amrali_wwi (grants verified with SHOW GRANTS).
wb87r2: wb87r1 start walk run 449658604812094 SUCCESS; results folder walks/wb87r1_20261219T121107Z, session 1797682510700976468, Discover run 248169550238451 was still RUNNING at 12:24Z (all 11 start rows PASS: J01 J02 W01-W09 M01, 0 console errors).
Review walk submitted 12:24Z: run 949815997176568 on my-gcp (journey.mjs --phase review --wait), results folder /Workspace/Users/amr.ali@databricks.com/walks/wb87r2_20261219T122320Z.
Rows not yet walked: REQ-538 REQ-540 REQ-542 REQ-561 REQ-563. D-33 cleanup pending: App inspire-c98-wb87, jobs, results folders.
WAITING 949815997176568 my-gcp when SUCCESS: fetch results from /Workspace/Users/amr.ali@databricks.com/walks/wb87r2_20261219T122320Z (workspace export-dir, my-gcp), then submit journey_docs.mjs wb87r2 -- --session 1797682510700976468 (base /Workspace/Users/amr.ali@databricks.com/walks), then per-row verdicts for REQ-538 REQ-540 REQ-542 REQ-561 REQ-563 and D-33 cleanup
