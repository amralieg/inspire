# c104w51r1 result (continues c104w51) (REQ-591, REQ-600, REQ-601, REQ-602)
Code state: all four rows are already on origin/dev (ft51 result cc2193554: REQ-600 c82251823 + 9bceb54d2, REQ-601 79968c4e8, REQ-602 adc102c0f, REQ-591 ft48 4e91b5e70); no code change needed. This task is the live walk only.
Build: dry-run v1.6.2-rc.8 of branch head 01c6a9641 (leak scan 0 hits); installer run 157794918774344 on my-gcp, scratch App inspire-c98-c104w51, install catalog c98_wk8_inst.
Deviation: catalog amrali_wwi holds no business tables (only _inspire* schemas), so the walk reads the existing c98_data1410g.fx tables (orders, payments, products, customers); no catalog or schema created.
D-33 cleanup list: App inspire-c98-c104w51; installer job; workspace folder /Users/<me>/c98c104w51; walk job runs/folders under /Workspace/Users/<me>/c104w51walks.
Lines added/removed: src 0/0, tests 0/0 (walk script app/scripts/live_walk/walkc104w51.mjs +~150/0).
Continuation: installer run 157794918774344 SUCCESS on my-gcp; App inspire-c98-c104w51 RUNNING (https://inspire-c98-c104w51-8259555029405006.gcp.databricksapps.com); App SP granted USE CATALOG on c98_data1410g and USE SCHEMA, SELECT on c98_data1410g.fx (statements SUCCEEDED).
Walk submitted: run 1120199973827031 on my-gcp (walkc104w51.mjs, --tables fx.orders,payments,products,customers --find), results folder /Workspace/Users/amr.ali@databricks.com/c104w51walks/c104w51r1_20261218T221207Z.
WAITING 1120199973827031 my-gcp when the walk ends: read walk results in the results folder, write one PASS/FAIL line per REQ-600/601/602, then launch the run with --launch for REQ-591 (--tables same, no --find), write rows, D-33 cleanup (App inspire-c98-c104w51, installer job, folders c98c104w51 and c104w51walks), then DONE
