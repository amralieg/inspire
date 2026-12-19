# wb87r2 result (continues wb87r1) (REQ-538 REQ-540 REQ-542 REQ-561 REQ-563)
Build: dry-run v1.6.2-rc.9 of origin/dev 484920d7a, my-gcp, scratch App inspire-c98-wb87, catalog c98_wk8_inst. Fixture tables: amrali_wwi.c98_c104w69_src.{customers,events,orders,products}.
Installer run 789009393192068 submitted 12:00:36Z on my-gcp.
Rows not yet walked: REQ-538 REQ-540 REQ-542 REQ-561 REQ-563.
Installer run 789009393192068 TERMINATED:SUCCESS on my-gcp; App inspire-c98-wb87 RUNNING, SP 182ef445 already holds USE CATALOG/USE SCHEMA/SELECT/READ METADATA on catalog amrali_wwi (grants verified with SHOW GRANTS).
wb87r2: wb87r1 start walk run 449658604812094 SUCCESS; results folder walks/wb87r1_20261219T121107Z, session 1797682510700976468, Discover run 248169550238451 was still RUNNING at 12:24Z (all 11 start rows PASS: J01 J02 W01-W09 M01, 0 console errors).
Review walk submitted 12:24Z: run 949815997176568 on my-gcp (journey.mjs --phase review --wait), results folder /Workspace/Users/amr.ali@databricks.com/walks/wb87r2_20261219T122320Z.
Rows not yet walked: REQ-538 REQ-540 REQ-542 REQ-561 REQ-563. D-33 cleanup pending: App inspire-c98-wb87, jobs, results folders.
wb87r3: review walk run 949815997176568 SUCCESS (my-gcp, results walks/wb87r2_20261219T122320Z, session 1797682510700976468): M02_monitor_done R01_list R02_detail R03_value PASS (desktop/light, 0 console errors, no bad responses; 5 use cases).
wb87r3: journey_docs walk submitted 12:35Z: run 280878540064197 on my-gcp, results folder /Workspace/Users/amr.ali@databricks.com/walks/wb87r3_20261219T123524Z.
Rows not yet walked: REQ-538 REQ-540 REQ-542 REQ-561 REQ-563 (verdicts need the ledger acceptance text per row and the 1280x800 viewport). D-33 cleanup pending: App inspire-c98-wb87, jobs, results folders.
WAITING 280878540064197 my-gcp when SUCCESS: fetch results.json from /Workspace/Users/amr.ali@databricks.com/walks/wb87r3_20261219T123524Z (databricks workspace export per file, not export-dir), then per-row verdicts for REQ-538 REQ-540 REQ-542 REQ-561 REQ-563 against ledger text on origin/dev, then D-33 cleanup (App inspire-c98-wb87, jobs, results folders)
