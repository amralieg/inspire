# c104w104r3 result (REQ-AUD-02, REQ-AUD-03, REQ-AUD-04), continues c104w104r2
Code audit on origin/dev aa1381c5c: AUD-02 built (370252c37, 7ecc3ee20; RunsPlanStep.jsx, test c49Aud02Suggested), AUD-03 built and earlier walked PASS (REQ-1407, REQ-1442), AUD-04 built (c58277a7f, 6235f43ca; test 8536a68cc). No code change needed; live walks owed.
Fixture: schema c98_c104w104_src in the existing scratch catalog with 4 tables (customers, products, orders, events), my-gcp.
r2: r1's install (dry-run v1.6.2-rc.9, scratch App inspire-c98-c104w104r1, my-gcp) was still running on this Arclet (upload finished 01:02Z); r2 did not start a second one. Installer run 487851522430618 submitted 01:02:59Z; log /home/amr.ali/c98w/c104w104r1/it/install.log, settings ~/rcset_c104w104r1.json.
REQ-AUD-02 BLOCKED walk running: journey probe counts [data-run-row] and [data-run-recommended] on the Review runs plan (runs 690350851430525 desktop launch, 461299332378885 laptop no-launch, my-gcp)
REQ-AUD-03 BLOCKED walk owed: needs a finished run with an unreadable table; the fixture schema has none (earlier PASS REQ-1407 on another build)
REQ-AUD-04 BLOCKED walk running: journey records the Data-step access note count (same runs); the fixture has no unreadable table, so only the no-note case is provable
SETUP-SKIP PASS installer run 487851522430618 TERMINATED SUCCESS, App inspire-c98-c104w104r1 RUNNING (deploy 01f1fb48..., v1.6.2-rc.9); walk run 337157723752726 1440x900 and 1280x800: envSkipsSetupWizard=true, no Setup Wizard text, 0 console, 0 4xx/5xx, assets index-BWby2VSo.js and index-BHxzpTyg.css
Code change: app/scripts/live_walk/journey.mjs +3 lines (walk probes only, no product change).
Cleanup (D-33) still owed: App inspire-c98-c104w104r1, schema amrali_wwi.c98_c104w104_src, installer folder, walk folders under c98walks.
WAITING 690350851430525,461299332378885 my-gcp when both end: export results from /Workspace/Users/amr.ali@databricks.com/c98walks/c104w104r3desktop_20261219T013057Z and ...laptop_20261219T013057Z, record AUD-02/04 rows from meta.aud02 and meta.aud04DataNote, then D-33 cleanup
