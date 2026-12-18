# c104w51 result (REQ-591, REQ-600, REQ-601, REQ-602)
Code state: all four rows are already on origin/dev (ft51 result cc2193554: REQ-600 c82251823 + 9bceb54d2, REQ-601 79968c4e8, REQ-602 adc102c0f, REQ-591 ft48 4e91b5e70); no code change needed. This task is the live walk only.
Build: dry-run v1.6.2-rc.8 of branch head 01c6a9641 (leak scan 0 hits); installer run 157794918774344 on my-gcp, scratch App inspire-c98-c104w51, install catalog c98_wk8_inst.
Deviation: catalog amrali_wwi holds no business tables (only _inspire* schemas), so the walk reads the existing c98_data1410g.fx tables (orders, payments, products, customers); no catalog or schema created.
D-33 cleanup list: App inspire-c98-c104w51; installer job; workspace folder /Users/<me>/c98c104w51; walk job runs/folders under /Workspace/Users/<me>/c104w51walks.
Lines added/removed: src 0/0, tests 0/0 (walk script app/scripts/live_walk/walkc104w51.mjs +~150/0).
WAITING 157794918774344 my-gcp when the installer run ends: confirm App RUNNING and wizard skipped, grant App SP read on c98_data1410g if needed, submit walkc104w51.mjs (--tables c98_data1410g.fx.orders,...payments --find), then launch run for REQ-591
