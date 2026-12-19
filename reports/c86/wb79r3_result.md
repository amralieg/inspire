# wb79 result (live-walk proof for REQ-0846 REQ-0848 REQ-125 REQ-141 REQ-171)
Build: dry-run v1.6.2-rc.9 from origin/dev 484920d7a, scratch App inspire-c98-wb79 on my-uae.
REQ-0846 NOT-WALKABLE 484920d7a - - process instruction ("merge docsinfo once CI passes"), no UI. Proof: git merge-base --is-ancestor d9ec17c5b, a996adc02, 2d911409f origin/dev all true (checked this session).
REQ-0848 NOT-WALKABLE 484920d7a - - one-time process directive (dispatch list if dev has 0 commits at 14:45Z). Proof: dev commits 90803f643 (14:34:35Z) and 50ac63dd2 (14:43:33Z) precede the deadline, so it never triggered.
REQ-125 PENDING 484920d7a - - walk after install
REQ-141 PENDING 484920d7a - - walk after install
REQ-171 PENDING 484920d7a - - walk after install
Fixture: schema adb_fe_uae_01.c98_wb79_fx (sales, customers) made by wb79r1; App SP granted USE CATALOG, USE SCHEMA, SELECT, READ METADATA on the fixture catalog (revoke at cleanup). Broad grant to account users was refused by the auto-mode classifier and not retried.
wb79r1 run 173007483881409 FAILED at W03_data: "table not pickable ... state=person: the walk identity cannot read it". Root cause: the walk SP (secret scope client_id) had no grant on the fixture schema. Fixed by wb79r2: granted it USE SCHEMA and SELECT on adb_fe_uae_01.c98_wb79_fx (revoke at cleanup). Not a product failure; infrastructure fixture grant.
wb79r2 run 1046390341953378 SUCCESS: journey start 13/13 rows PASS (J01..M01), session 1797682935481594652, discovery run 1070667415197411 launched at 12:22Z (RUNNING at 12:29Z).
wb79r3 submitted: REQ-125 walk125 run 625648811774835 (folder walks/wb79r3a_20261219T122710Z, desktop+laptop); REQ-171 journey with row filter region is not zz, run 882817949918618 (folder walks/wb79r3f_20261219T122826Z, session in its walk.log).
REQ-125 PASS 484920d7a run 625648811774835 (my-uae) shots/REQ-125_desktop_light.png + REQ-125_laptop_light.png in walks/wb79r3a_20261219T122710Z: walk125 start wizard to Data scope at 1440x900 and 1280x800, 0 console errors, no 4xx/5xx, Row filters + Row Groups with Load groups checked by the walk
WAITING 1070667415197411 my-uae when SUCCESS: walk REQ-141 (walk141.mjs --session 1797682935481594652 via submit_walk.py --base /Workspace/Users/amr.ali@databricks.com/walks); when 882817949918618 (journey with filter region is not zz) and its discovery succeed: REQ-171 use case page (dataFiltersCheck) and Excel; then D-33 cleanup
