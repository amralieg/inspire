# wb79 result (live-walk proof for REQ-0846 REQ-0848 REQ-125 REQ-141 REQ-171)
Build: dry-run v1.6.2-rc.9 from origin/dev 484920d7a, scratch App inspire-c98-wb79 on my-uae.
REQ-0846 NOT-WALKABLE 484920d7a - - process instruction ("merge docsinfo once CI passes"), no UI. Proof: git merge-base --is-ancestor d9ec17c5b, a996adc02, 2d911409f origin/dev all true (checked this session).
REQ-0848 NOT-WALKABLE 484920d7a - - one-time process directive (dispatch list if dev has 0 commits at 14:45Z). Proof: dev commits 90803f643 (14:34:35Z) and 50ac63dd2 (14:43:33Z) precede the deadline, so it never triggered.
REQ-125 PENDING 484920d7a - - walk after install
REQ-141 PENDING 484920d7a - - walk after install
REQ-171 PENDING 484920d7a - - walk after install
Fixture: schema adb_fe_uae_01.c98_wb79_fx (sales, customers) made by wb79r1; App SP granted USE CATALOG, USE SCHEMA, SELECT, READ METADATA on the fixture catalog (revoke at cleanup). Broad grant to account users was refused by the auto-mode classifier and not retried.
wb79r1 run 173007483881409 FAILED at W03_data: "table not pickable ... state=person: the walk identity cannot read it". Root cause: the walk SP (secret scope client_id) had no grant on the fixture schema. Fixed by wb79r2: granted it USE SCHEMA and SELECT on adb_fe_uae_01.c98_wb79_fx (revoke at cleanup). Not a product failure; infrastructure fixture grant.
WAITING 1046390341953378 my-uae when SUCCESS: read results.json in /Workspace/Users/amr.ali@databricks.com/walks/wb79r2_20261219T121904Z (journey --phase start, get JOURNEY_SESSION from walk.log); then walk REQ-125 (walk125.mjs --phase start --no-launch --tables ...), REQ-141 (walk141.mjs --session), REQ-171 (excel + use case page, dataFiltersCheck.mjs) at 1440x900 and 1280x800; then D-33 delete App inspire-c98-wb79, installer job, folders c98wb79 and walks/wb79*, schema c98_wb79_fx, revoke SP grants (walk SP 7332c15d-aa7c-4a22-b18f-86b3d7e1f16f, App SP 5354858a-6734-47e2-9cb7-05ea31124a19)
