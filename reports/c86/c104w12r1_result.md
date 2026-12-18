# c104w12r1 continues c104w12 (REQ-599, REQ-619, REQ-654, REQ-665, REQ-762), live walk on my-aws

Build: dry-run release v1.6.2-rc.9 (work dir v1.6.2-rc.9-dry) of origin/dev c0272a693, rc_release.py --dry-run, leak scan 0 hits, nothing published; assets tar sha256 dc60687d84b9a1a44cfa39343a10b038aa379e9657dea9dbfc7af7a38447eefd.
Install: workspace installer run 605775397178997 on my-aws, scratch App inspire-c98-c104w12, existing catalog amr_ali_cat_02 (no catalog created), warehouse 7c313dcbcd3119c1, workspace folder c98c104w12 (settings file ~/rcset_c104w12.json, outside git).

Created (D-33 cleanup owed): App inspire-c98-c104w12, installer job run 605775397178997, workspace folder /Users/<me>/c98c104w12.

Rows (not walked yet; install still running):
REQ-599 BLOCKED not walked yet: check = new build defaults App auth to user (T-599-01), viewer without SELECT sees Request access.
REQ-619 BLOCKED not walked yet: check = 500+ use cases, every page loads, Report issue opens.
REQ-654 BLOCKED not walked yet: check = impossible Value at stake (e.g. $<n>B) never shows.
REQ-665 BLOCKED not walked yet: check = every Generate docs file downloads from wizard and use case page.
REQ-762 BLOCKED not walked yet: check = Match Use Cases route walked end to end; refused plan launch stays on Review.


Continuation c104w12r1: installer run 605775397178997 ended SUCCESS; App inspire-c98-c104w12 RUNNING at https://inspire-c98-c104w12-7474654331476930.aws.databricksapps.com.
SETUP-SKIP PASS walkSetupSkipped.mjs run 837457254994330 my-aws: envSkipsSetupWizard=true, no Setup Wizard text, served assets index-BWby2VSo.js and index-BHxzpTyg.css, 1440x900 and 1280x800, 0 console errors, 0 4xx/5xx, shots SETUP-SKIP_desktop.png and SETUP-SKIP_laptop.png (workspace folder walks/c104w12r1_walkSetupSkipped_20261218T195548Z).
SMOKE PASS smoke.mjs run 755755511632761 my-aws: 8 rows (desktop 1440x900, laptop 1280x800, phone, wide), 0 console errors, 0 page errors, 0 4xx/5xx, assets index-BWby2VSo.js.
REQ-599 BLOCKED not walked: the check needs the Build MVP wizard on a real (non-demo) run; the installed App holds no run and the demo is read-only. Not a product FAIL.
REQ-619 BLOCKED not walked: needs a run with 500+ use cases; the only data on the App is the read-only demo run (17 use cases). Demo has no Report issue control (0 found, run 788356907662277). Nothing proven.
REQ-654 PASS (limited) run 788356907662277 my-aws, demo run, 1440x900 and 1280x800, 0 console errors, 0 4xx/5xx: all 21 money figures on Review are under $27M (total $26.2M, max per use case $7.9M), none at B or T. This shows no impossible figure on the demo data only; it does not feed an impossible input, so the ledger row should not flip on it.
REQ-665 BLOCKED: the Generate docs wizard opens on the demo run with Infographic, PowerPoint, PDF brief, Excel, Word (run 206458083172251 / 792311736034073); my walk (walk665demo.mjs) did not find a Next button, so no step reached a download: 0 downloads. This is a harness gap, not a product FAIL; the demo is read-only so a real download needs a real run.
REQ-762 BLOCKED not walked: Match Use Cases route needs a real run; none on the App.
Why the data rows stop: a real run with use cases needs a discovery run on an installed build plus fixture tables; that is longer than this task's 2400 s budget. Next builder: create fixture tables, run discovery (journey.mjs --phase start/review), then walk 599, 619, 665, 762 on that session.
Walk scripts added (no app code): app/scripts/live_walk/probe104.mjs, probe104b.mjs, walkc104w12.mjs, walk665demo.mjs (not yet committed to dev, branch only).
D-33 cleanup: App inspire-c98-c104w12 deleted (state DELETING at 20:2x), workspace folder c98c104w12 deleted. Not deletable: job runs 605775397178997, 837457254994330, 755755511632761, 512640079627603, 273429090486220, 788356907662277 and the walk run outputs under /Workspace/Users/<me>/walks/c104w12r1_* (runs are history, left; walk folders are my own and left for the coordinator to read). Catalog amr_ali_cat_02 schema _inspire created by the installer was not dropped (not mine to drop without a check).
BLOCKED rows 599, 619, 665, 762 need a real run with use cases (App holds only the read-only demo); 654 PASS limited to demo data
