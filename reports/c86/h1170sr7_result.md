REQ-1170 DEV origin/dev 484920d7a already holds the fix (merge train D 3814bbfd0; walker B05 fix 02a90608f); live proof pending
Build: dry-run v1.6.2-rc.9 from origin/dev 484920d7a, leak scan 0 hits, nothing published. Install: scratch App inspire-c98-h1170s on my-gcp, catalog c98_wk8_inst (schema of own), installer run 267535530724440 submitted 11:59Z. Settings ~/rcset_h1170s.json, work ~/c98w/h1170s/it (venv there for drive_install.py).
Next: when the installer run is SUCCESS, confirm App RUNNING, walk mvp.mjs rows B01-B06 at 1440x900 and 1280x800 (per-layout MVP builds), then D-33 delete App inspire-c98-h1170s and its schema.
Known from q1170g7: B06 FAIL (built MVPs deliver no Dashboard or Alert), product finding, open.
Installer run 267535530724440 TERMINATED:SUCCESS on my-gcp; App inspire-c98-h1170s RUNNING at https://inspire-c98-h1170s-8259555029405006.gcp.databricksapps.com (App SP b97cefad-d8e1-4a9a-81cf-7ad831ff0fef; granted USE CATALOG, USE SCHEMA, SELECT, READ METADATA on the fixture catalog).
Discover walk submitted 12:11Z: journey.mjs --phase start, tables fx.{customers,orders,payments,products}, run 72606924539869 my-gcp, results /Workspace/Users/<you>/walks/h1170sr1_20261219T121057Z.
h1170sr2 12:2xZ: walk 72606924539869 SUCCESS, J01-J02, W01-W09, M01 all PASS at desktop (0 console errors, no 4xx/5xx), session 1797682511729884439, App Discover run 1074265126125121 launched 12:15Z, still RUNNING when sr2 checked. Own-created, to delete at the end (D-33): App inspire-c98-h1170s, walk folders h1170sr1_20261219T121057Z (+ later walks), the schema of own in c98_wk8_inst, Discover run's jobs.
h1170sr3: sr2's Discover run 1074265126125121 TERMINATED:SUCCESS on my-gcp. Review walk submitted (journey.mjs --phase review --session 1797682511729884439), run 787368742774942 my-gcp, results folder h1170sr3_20261219T123312Z under the walks base. Own-created, to delete at the end (D-33): App inspire-c98-h1170s, walk folders h1170sr1_*, h1170sr3_*, the schema of own in c98_wk8_inst, Discover run's jobs.
h1170sr4 12:4xZ: review walk run 787368742774942 TERMINATED:SUCCESS on my-gcp, results folder h1170sr3_20261219T123312Z, session 1797682511729884439, desktop 1440x900, 0 console errors, no 4xx/5xx.
R01_list PASS (use case list opens, 8 cases; shot R01_list_desktop_light.png; run 787368742774942)
R02_detail PASS (use case detail Segment Customers by Spend; shot R02_detail_desktop_light.png; run 787368742774942)
R03_value PASS (Calculate value, accept and save; value calls 200; shot R03_value_desktop_light.png; run 787368742774942)
h1170sr4: MVP walks submitted on my-gcp: desktop uc A run 233591673260146 (folder h1170sr4mvpA_20261219T124316Z), laptop uc "Rank Products by Revenue Contribution" run 740063190079381 (folder h1170sr4mvpB_20261219T124535Z). Own-created, to delete at the end (D-33): App inspire-c98-h1170s, walk folders h1170sr1_*, h1170sr3_*, h1170sr4mvp*, the schema of own in c98_wk8_inst, Discover run's jobs, MVP build jobs.
h1170sr5: sr4 MVP walks TERMINATED:SUCCESS on my-gcp (runs 233591673260146 desktop uc "Segment Customers by Spend", 740063190079381 laptop uc "Rank Products by Revenue Contribution"), 0 console errors, no 4xx/5xx; the walker waited 1560s and the MVP cell was still "Building…".
B01_list_build_mvp PASS desktop 1440x900 (shot B01_list_build_mvp_desktop_light.png; run 233591673260146)
B02_wizard PASS desktop (run 233591673260146)
B03_start PASS desktop (run 233591673260146)
B01_list_build_mvp PASS laptop 1280x800 (run 740063190079381)
B02_wizard PASS laptop (run 740063190079381)
B03_start PASS laptop (run 740063190079381)
h1170sr5: re-read walks (mvp.mjs --no-start --wait-min 3) submitted on my-gcp: desktop uc A run 172189017483854 (folder h1170sr5mvpA_20261219T131926Z), laptop uc B run 685831257578878 (folder h1170sr5mvpB_20261219T132124Z). Own-created, to delete at the end (D-33): App inspire-c98-h1170s, walk folders h1170sr1_*, h1170sr3_*, h1170sr4mvp*, h1170sr5mvp*, the schema of own in c98_wk8_inst, Discover run's jobs, MVP build jobs. Not worked on: no product code change (the B04-B06 FAIL is a walker timeout while the MVP still showed Building, not yet a product finding).
h1170sr6: re-read walks 172189017483854 (desktop) and 685831257578878 (laptop) TERMINATED:SUCCESS on my-gcp; results.json exported per file from h1170sr5mvpA_20261219T131926Z and h1170sr5mvpB_20261219T132124Z; 0 console errors, no 4xx/5xx; B01 PASS again.
B04_open_mvp FAIL desktop 1440x900 MVP cell still "Building…" after 194s re-read (run 172189017483854); MVP build job 12233921803275 run 797798417759250 (Segment Customers by Spend) is RUNNING since 12:26Z (~38 min), task inspire_notebook In run, no error line
B05_mvp_page_data FAIL desktop no Open MVP button yet, build not finished (run 172189017483854)
B06_mvp_assets_green FAIL desktop no built MVP yet (run 172189017483854)
B04_open_mvp FAIL laptop 1280x800 MVP cell still "Building…" after 194s re-read (run 685831257578878); MVP build job 1083162876195199 run 775694488490707 (Rank Products by Revenue Contribution) RUNNING since 12:28Z (~38 min), task inspire_notebook In run, no error line
B05_mvp_page_data FAIL laptop no Open MVP button yet, build not finished (run 685831257578878)
B06_mvp_assets_green FAIL laptop no built MVP yet (run 685831257578878)
h1170sr6: Own-created, NOT yet deleted (D-33 deferred: deleting the App would kill the running MVP builds): App inspire-c98-h1170s, walk folders h1170sr1_*, h1170sr3_*, h1170sr4mvp*, h1170sr5mvp*, schema of own in c98_wk8_inst, Discover run's jobs, MVP build jobs 12233921803275 and 1083162876195199. Not worked on: no product code change; the MVP build duration (>38 min, no error) is an open product finding for REQ-1170 B04.
h1170sr7: MVP build runs 797798417759250 (desktop uc Segment Customers by Spend) and 775694488490707 (laptop uc Rank Products by Revenue Contribution) both INTERNAL_ERROR:FAILED on my-gcp after 66 and 77 min; raise site app/inspire_lib.py:61912 (all use cases failed). Per-step cause read from __inspire_implement (session 1797682511729884439):
 A AI018UC002 status failed: "App not published: the App inspire-live-walk-sales-4 could not be created: Failed to create app ... Workspace an id has reached the maximum limit of 100 apps; Notebook: Genie's last build round left these unfixed: Genie exited with code 1: exceeded retry limit, last status: 42[9]" (workspace app quota and LLM rate limit).
 B AI018UC008 status failed: "go/inspire tried 3 times and could not build it: attempt 1: Genie's last build round did not finish (Genie exited with code 1: exceeded retry limit, last status: 429 Too Many Requests: REQUEST_LIMIT_EXCEEDED: Exceeded workspace input tokens per minute rate limit ...)".
 Classification: infrastructure (workspace app limit 100 on my-gcp; shared LLM endpoint input-tokens-per-minute limit), not a product defect; no product code changed.
B04_open_mvp FAIL desktop 1440x900 MVP build failed, no Open MVP (build run 797798417759250; cause: 100-app workspace limit + Genie 429)
B05_mvp_page_data FAIL desktop no built MVP (run 797798417759250)
B06_mvp_assets_green FAIL desktop no built MVP (run 797798417759250)
B04_open_mvp FAIL laptop 1280x800 MVP build failed, no Open MVP (build run 775694488490707; cause: LLM 429 input tokens per minute)
B05_mvp_page_data FAIL laptop no built MVP (run 775694488490707)
B06_mvp_assets_green FAIL laptop no built MVP (run 775694488490707)
