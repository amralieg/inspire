# wkA5r1 (continues wkA5): REQ-594f REQ-594g REQ-594i live walks
Walked dev: 3579058456cf9da3429b21f8de8e0ba766c1d7fc (origin/dev at start).
Prior attempts (read, not repeated): origin/scratch/c98_c104w98r4 reports PASS on older dev aa1381c5c (my-gcp); this brief asks for a fresh walk on current dev, so those do not count here.
Build: dry-run release v1.6.2-rc.9 of origin/dev 3579058456 (leak scan 0 hits), wheels via pypi-proxy, assembled with rc_release.py --dry-run; nothing published.
Install: scratch App inspire-c98-wka5 on my-aws, install schema amr_ali_cat.c98_wkA5_inst, installer run 838688984383731.
REQ-594f NOT WALKED (no PASS claimed)
REQ-594g NOT WALKED (no PASS claimed)
REQ-594i NOT WALKED (no PASS claimed)
D-33 cleanup pending: App inspire-c98-wka5, schema amr_ali_cat.c98_wkA5_inst, any fixture schema c98_wkA5_src.
wkA5r1: App inspire-c98-wka5 RUNNING on my-aws (apps get), installer run 838688984383731 SUCCESS. Fixture schema amr_ali_cat_02.c98_wka5_src (customers, products, orders, events) created; App SP granted USE CATALOG, READ METADATA, USE SCHEMA, SELECT. Setup-skip walk run 734675113954197 (my-aws) submitted.
SETUP-SKIP PASS installed dry-run v1.6.2-rc.9 of origin/dev 3579058456, App https://inspire-c98-wka5-7474654331476930.aws.databricksapps.com (apps get RUNNING), walk run 734675113954197 (my-aws, walkSetupSkipped.mjs) 1440x900 and 1280x800: /api/defaults envSkipsSetupWizard=true, no Setup Wizard text, assets index-DI01s6Qu.js and index-BHxzpTyg.css, console 0, page 0, 4xx/5xx 0; shots reports/c86/wkA5r1_shots/SETUP-SKIP_desktop.png and _laptop.png
Journey start walk (journey.mjs --phase start, 4 fixture tables) submitted as run 898023637750165 (my-aws).
WAITING 898023637750165 my-aws fetch walks/wkA5r1j_20261219T063942Z results.json; on PASS take the session id from it and submit walk594.mjs --session <id> on my-aws
