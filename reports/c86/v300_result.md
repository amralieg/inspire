# v300 result (REQ-300)
Build: dry-run release v1.6.2-rc.9 of origin/dev cbd61fded (nothing published). Profile my-gcp, scratch App inspire-c98-v300, installer run 630986153303836 (submitted 13:14Z), catalog c98_proofoutcome1, workspace folder c98v300.
Created (D-33, delete before DONE): App inspire-c98-v300; schema amrali_cat_02.c98_v300_fx (tables veg, fruit, grain); workspace folders c98v300 and walks folder; any job the App creates.
Next: when the installer run ends SUCCESS, grant the App SP USE SCHEMA, SELECT, READ METADATA on the fixture schema (walk identity owns it), submit walk300_408.mjs --tables amrali_cat_02.c98_v300_fx.veg,fruit,grain --revoke-app-sp <SP> --warehouse 2023d0a3a188bd24, fetch results, then D-33 cleanup.
WAITING 630986153303836 my-gcp installer run ends; then grant fixture and submit the REQ-300 walk
