# wb51r2 result: live-walk proof for REQ-646 REQ-647 REQ-649 REQ-651 REQ-655 REQ-656
Build: dry-run v1.6.2-rc.9-dry from origin/dev d3e8b1a94 (0 leak hits), scratch App inspire-c98-wb51 on my-gcp (installer run 602259379413675 SUCCESS), catalog c98_wk8_inst.
Created for cleanup (D-33): App inspire-c98-wb51, workspace folder c98wb51 and c98wb51r2walks, schema _inspire in c98_wk8_inst, fixture schema c98_wk8_data.c98_wb51r2.
Builder notes (unverified leads): 649 and 656 had no live walk before; 646/647/651/655 have earlier builder runs.
Submitted on my-gcp against App inspire-c98-wb51 (fixture tables c98_wk8_data.c98_wb51r2.orders, customers; App SP and account users granted):
- REQ-646 walk646.mjs run 178494741635409, folder /Workspace/Users/amr.ali@databricks.com/c98wb51r2walks/wb51r2_646_20261219T084233Z
- REQ-647 journey.mjs --stop-after domains run 886265180834936, folder .../wb51r2_647_20261219T084421Z
- Journey start (launches Discover; session id feeds REQ-651, REQ-655, REQ-656) run 169466745616377, folder .../wb51r2_start_20261219T084600Z
Not yet walked: REQ-649 (needs a both-paths DOM-diff walk script), REQ-651, REQ-655, REQ-656 (need the session from the start run and a finished Discover run).
REQ-646 PASS dev d3e8b1a94 build v1.6.2-rc.9-dry, App inspire-c98-wb51 (my-gcp), walk run 178494741635409, shots REQ-646_desktop.png (1440x900) and REQ-646_laptop.png (1280x800): Data step picker uses lucide-book for catalog, lucide-database for the 3 schemas, lucide-table for the 8 tables, both viewports, 0 console errors, 0 4xx/5xx. Not proven: the view icon (the fixture has no views, "VIEW ROWS 0").
REQ-647 FAIL(partial) dev d3e8b1a94, walk run 886265180834936, shot W07_domains_desktop_light.png (1440x900 only): tiles with table count ("1 table"), each tile has edit, remove, merge and split buttons, a + tile, a Remove all button, 0 "Domain actions" buttons, 0 console errors, 0 4xx/5xx, served index-6Gvroceo.js and index-BHxzpTyg.css equal the build dist. NOT proven: "5 per row" (the fixture proposes 2 domains, so the grid shows 3 tiles including +; perRow=2). No 1280x800 cell. Needs a fixture with 5 or more domains.
