# wb60 result (dev d3e8b1a94, release v1.6.2-rc.7 dry-run, scratch App inspire-c98-wb60 on my-uae)

Builder results read for all six rows: five are NOT-WALKABLE by the builders' evidence (no app behaviour: legal doc, Drive deck, process rules, duplicate of REQ-563). Only REQ-AUD-12 (= REQ-594k effort-saved counts) has an on-page number to walk against SQL. No row is marked PASS until the walk runs.

Created for D-33 cleanup: App inspire-c98-wb60, installer run 489725735370692, workspace folder c98wb60, install schema in the settings catalog.


wb60r1 note: run 489725735370692 failed on my-uae by configuration, not product: the installer settings named a catalog the user neither owns nor can create schemas in (GRANT USE CATALOG / CREATE SCHEMA refused). Resubmitted on my-uae with a scratch catalog the user owns. Build recipe that worked: build_via_proxy.py, extract inspire-assets.tar into a folder, rc_release.py <tag> <repo root> <repo root> --assets <that folder> --app-sha d3e8b1a94 --agent-sha d3e8b1a94 --dry-run --work <tag>, settings need extra_leak_pattern "(?!x)x"; then drive_install.py. Release v1.6.2-rc.7 dry-run from dev d3e8b1a94, leak scan 0 hits.
Created for D-33 cleanup: App inspire-c98-wb60, workspace folder c98wb60, install schema in the owned scratch catalog.


wb60r2: installer run 521421750917188 SUCCESS (my-uae, release v1.6.2-rc.7 built from d3e8b1a94, App inspire-c98-wb60 RUNNING, installed against the existing schema wgen2_scratch._inspire which is NOT mine: never delete it). Walk identity granted CAN_USE on the App and USE CATALOG/USE SCHEMA/SELECT on wgen2_scratch. Walk script app/scripts/live_walk/walkaud12.mjs (opens #/results/<run>, opens the Discovery effort saved box, compares use cases with SQL count 17, checks hours arithmetic and the box total).
REQ-AUD-16 PASS 6b988c382 rule commit 2210383e2 is an ancestor of origin/dev; CLAUDE.md line 71/82 states the order; node --test backend/test/repoLedger.test.js 4 pass 0 fail (run on dev copy). Process rule, no UI.
REQ-AUD-17 PASS 6b988c382 CLAUDE.md line 73 defines ETA done; same repoLedger test asserts it (4 pass 0 fail). Process rule, no UI.
REQ-AUD-11 BLOCKED not walkable: duplicate of REQ-563 human review step, no app behaviour (builder yreqaud11 DONE 15cd87099).
REQ-AUD-14 BLOCKED not walkable: Drive deck update, deck URL removed from ledger, outward-facing (builder qaud14); goes to amr-asks.sh.
REQ-AUD-15 BLOCKED not walkable: legal document edits, not product code (builder yreqaud15).
REQ-AUD-12 pending: walk run 328817370188629 on my-uae, results folder /Workspace/Users/amr.ali@databricks.com/c98wb60r2/wb60r2_20261219T085744Z; SQL expectation: run 6669818193324296965 has 17 use cases.
D-33 to delete after the walk: App inspire-c98-wb60, workspace folders c98wb60 and c98wb60r2, run results. No schema or catalog was created by me (wgen2_scratch._inspire pre-exists, left alone).
wb60r3: run 328817370188629 failed by a walker bug, not the product: walkaud12 opened #/results/<run>, which is not a route (app redirected to #/home, walk stopped on the home page, 45 s wait for [data-consultant-saved]). Fixed at b15da9d4a: route is #/review/<run>; test walkaud12.test.mjs fails before, passes after; same bad route fixed in walk489.mjs; closing grep for '#/results' in live_walk shows only a comment and a negative assertion.
Walk resubmitted on my-uae: run 760779431332554, results folder /Workspace/Users/amr.ali@databricks.com/c98wb60r3/wb60r3_20261219T091224Z. D-33 also delete: that folder.
wb60r4: run 760779431332554 failed by a walker bug, not the product: page showed 17 use cases (= SQL 17), 102 hours, box "$25.5K"; walkaud12 read the amount as 25.5 not 25500. Fixed at 0114feec3 (money() parses K/M; test walkaud12.test.mjs extended). Walk resubmitted on my-uae: run 697308716460573, results folder /Workspace/Users/amr.ali@databricks.com/c98wb60r4/wb60r4_20261219T092108Z. D-33 also delete: folder c98wb60r4.
wb60r5: REQ-AUD-12 PASS dev d3e8b1a94 (release v1.6.2-rc.7) walk run 697308716460573 (my-uae) shots reports/c86/wb60r5_shots/REQ-AUD-12_desktop.png (1440x900) and REQ-AUD-12_laptop.png (1280x800). Clicked: #/review/<run 6669818193324296965>, opened the Discovery effort saved box. Page: 17 use cases = SQL 17; 102 hours; box $25.5K = 102 x $250 (K parsed as 25500). 0 console errors, 0 page errors, 0 bad responses at both viewports. Raw results.json and walk.log in reports/c86/wb60r5_shots/.
D-33 cleanup: App inspire-c98-wb60 delete accepted (state Deleting resources, my-uae); workspace folders c98wb60, c98wb60r2, c98wb60r3, c98wb60r4 deleted (rc 0, no longer listed). Not deleted, not mine: schema wgen2_scratch._inspire (pre-existing). No jobs, alerts, dashboards or Genie spaces created.
Not walkable, not worked: REQ-AUD-11, REQ-AUD-14, REQ-AUD-15 (BLOCKED above); REQ-AUD-14 goes to amr-asks.sh (outward-facing Drive deck).
DONE a01ec4f6d
