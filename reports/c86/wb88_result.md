# wb88 live-walk proof: REQ-564 REQ-574 REQ-579 REQ-580 REQ-585 (state file)
Build: origin/dev 484920d7a, dry-run v1.6.2-rc.9 (leak scan 0 hits), assets via pypi-proxy. Profile my-uae, scratch App inspire-c98-wb88.
Work (Arclet inspire-w16): ~/c98w/wb88 (repo/, it/, work/wb88 = release, it/venv has databricks-sdk), settings ~/rcset_wb88.json (INSPIRE_RC_SETTINGS), install log it/install.log.
Resume install: INSPIRE_RC_SETTINGS=~/rcset_wb88.json it/venv/bin/python ~/inspire_kit/drive_install.py ~/c98w/wb88/repo v1.6.2-rc.9 inspire-c98-wb88 (work/v1.6.2-rc.9 -> wb88 symlink).
Fixture (D-33 cleanup owed): schema vibe_airline_v509.c98_wb88_fx (tables customers 500 rows, orders 2000 rows) on my-uae. Created also: App inspire-c98-wb88, workspace folder /Users/amr.ali@databricks.com/c98wb88.
Walk plan (dev walkers): 585 = walk1234.mjs --tables <fx>; 579 = walk579.mjs; 574 = journey (start) then walk620 --each-generate, journey_docs, svg574 --session; 564 = journey_docs PDF/PPTX content check on the same session; 580 = NOT-WALKABLE (agent notebook widget; c34_alltables_test.py).
WAITING 539188419136535 my-uae when the installer run ends SUCCESS: read the App URL, confirm the served asset hash, grant the walk identity and App SP on the fixture schema, then run journey.mjs --phase start with the fixture tables
