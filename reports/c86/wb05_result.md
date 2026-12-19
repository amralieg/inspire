wb05 state (dev sha d3e8b1a94487a7c084ab7a1d4124d9da25f9fdbc; all builder fix commits verified ancestors of it)
Build: dry-run release v1.6.2-rc.5 of d3e8b1a94, files in ~/c98w/wb05/it/work/v1.6.2-rc.5/release, settings ~/rcset_wb05.json (profile my-uae, catalog inspire_01, App inspire-c98-wb05, folder c98wb05). Python with databricks sdk: ~/c98w/q780/venv/bin/python.
Installer run 528561994468259 on my-uae (drive_install.py process may have ended; poll the run, state in ~/c98w/wb05/it/work/state.json).
Fixture: adb_fe_uae_01.c98_wb05_fx tables orders, customers, tickets (walk SP inspire-walk-uae2 481e9747-154f-44d0-b5a6-b7f8567202e5 granted USE CATALOG/USE SCHEMA/SELECT), restricted_hr (no grants, for the denied-table rows). ~/c98w/wb05/it/sql.sh "<stmt>" runs SQL on my-uae.
Next after install: grant the App SP USE CATALOG, USE SCHEMA, SELECT, READ METADATA on adb_fe_uae_01 (scripts/grant_walk_identity.py --app); journey.mjs --phase start (REQ-1113 W05_links) then review/MVP walks (REQ-1116/1117), walk812 (REQ-1123), walk037 + walk593a (REQ-1121/1122) once a discovery session finishes.
Cleanup (D-33): App inspire-c98-wb05, installer job/folder c98wb05, schema adb_fe_uae_01.c98_wb05_fx, inspire_01 install schema.
WAITING 528561994468259 my-uae poll installer run to SUCCESS, grant App SP on fixture catalog, then run journey.mjs --phase start
