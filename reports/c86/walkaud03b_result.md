# walkaud03b result (REQ-AUD-03 data-access matrix)
Probe fault root cause: app/scripts/live_walk/walkaud03cells.mjs (original open() at the first commit d7e365af7) read the Data step picker 3 s after expanding the catalog/schema while the list still showed "Loading", so no table was listed yet. The App was not at fault. Fix (already on the branch, fcc1d854b): open() waits for /^Loading/ to hide (up to 180 s) after each expand; this rerun used it.
Build: App inspire-c87-walkaud03 v1.6.2 (dev c048bab06) on my-adp. Runs 825992960148660 (c1), 579719877365738 (c2), 727501132103924 (c3), 530525920804154 (c4), all SUCCESS, both viewports 1440x900 and 1280x800, console errors 0, page errors 0, 4xx/5xx 0. Screenshots in reports/c86/walkaud03b_shots/<id>.png. Clicked: Get Started, Start New Discovery, Business Name, Next, Choose data, expand catalog, expand schema, "Show tables I can't read yet".
Not done: served asset hash vs build (App needs OAuth; profile my-adp is PAT, so the page could not be fetched with a token); no fail-first test added since the App is not at fault and the walk script change was already committed.
REQ-AUD-03_c1_deployer_only PASS items and orders each listed as "cannot read this yet - Let it read" (request-access action), desktop+laptop, 0 console/4xx/5xx
REQ-AUD-03_c2_rls PASS row-filter table readings listed as readable, desktop+laptop, 0 console/4xx/5xx
REQ-AUD-03_c3_cls PASS column-mask table members listed as readable, desktop+laptop, 0 console/4xx/5xx
REQ-AUD-03_c4_inaccessible PASS open_events listed, sealed_events named with "cannot read this yet - Let it read", desktop+laptop, 0 console/4xx/5xx
Caveat: c2/c3 check only that the table is listed; the walk does not read row or column content, so the filter/mask effect itself is not verified.
