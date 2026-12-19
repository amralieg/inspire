# v1470 result (REQ-1470)
Note: the ledger row REQ-1470 (anomaly notebook VALUE_AT_STAKE_FORMULA guard) is not walkable in a fresh App (g1470). The gap named in the brief (Copy clipboard text, scrollable statement box in the permission dialog) is REQ-300 behaviour; walked with walk300_408.mjs.
Build: dry-run v1.6.2-rc.9 from origin/dev 56d14ea0e, scratch App inspire-c98-v1470 on my-gcp, installer run 196765405284005.
Fixture (to delete, D-33): schema c98_wk8_inst.c98_v1470_fx (tables t1,t2,t3); workspace folder /Users/<me>/c98v1470; App inspire-c98-v1470.
WAITING 196765405284005 my-gcp when installer SUCCESS: grant walk identity and App SP on c98_wk8_inst.c98_v1470_fx, submit walk300_408.mjs (--tables c98_wk8_inst.c98_v1470_fx.t1,t2,t3 --revoke-app-sp <SP> --warehouse 2023d0a3a188bd24), record rows, delete App/fixture
