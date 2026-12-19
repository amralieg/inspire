# wb25 result (REQ-549 REQ-556 REQ-558 REQ-559 REQ-586a REQ-587)

Base: origin/dev d3e8b1a94. Builder results read: q549, yreq556, q558, yreq559, yreq586a, yreq587 (all "already on dev", tests pass, no live walk done by them).
Progress: wheels via proxy (my-uae), dry-run release v1.6.2-rc.8 of d3e8b1a94 (leak scan 0 hits), installer job submitted on my-uae for scratch App inspire-c98-wb25, catalog amrali_wwi.
Fixture tables created: amrali_wwi.c98_wb25_src.{customers,orders,franchises}; franchises has NO date column (REQ-558 no-date case), orders and customers have dates.
Created resources (D-33, cleanup pending): App inspire-c98-wb25, schema amrali_wwi.c98_wb25_src, workspace folder /Users/amr.ali@databricks.com/c98wb25, installer run 950016003527727. Helper state: ~/c98w/wb25 (it/, settings ~/rcset_wb25.json, sql.py; python with SDK: ~/c98w/c104w85c1/venv/bin/python).
Walk plan: 549+559 journey_docs.mjs on a finished discovery of orders+customers (real PDF/PPTX bytes, use-case name/problem/solution/value, View/Download/Go to asset, value page); 558 Kinds/value step on franchises (no 422, no Retry, number vs SQL); 556 App permissions API (users CAN_USE only, no CAN_MANAGE grant); 586a installed notebooks thin + inspire_lib, tags preserved; 587 wizard shows both paths (Discover / Match), Classify, Links, Domains, Runs.
Code changes: 0 lines added/removed (src, tests).

Install: run 950016003527727 SUCCESS on my-uae; App inspire-c98-wb25 RUNNING (build v1.6.2-rc.8 of d3e8b1a94); App SP and walk SP (inspire_test_nonadmin) granted USE CATALOG/USE SCHEMA/SELECT(+READ METADATA for App SP) on amrali_wwi.c98_wb25_src; both CAN_MANAGE on the walks folder. A grant to `account users` was refused by the auto-mode classifier and skipped.
REQ-556 PASS d3e8b1a94 GET apps permissions inspire-c98-wb25 (my-uae): users=CAN_USE only; CAN_MANAGE only owner and admins(inherited); no SP/other principal holds CAN_MANAGE; no screenshot (API row)
REQ-586a PASS d3e8b1a94 installed bundle inspire_discover and inspire_generate notebooks are 40 lines each, both pin INSPIRE_LIB_SHA256=08dcda3f1a09..., installed inspire_lib.py sha256 equals the pin and the repo file; job tags checked on the live Discover run (below); no screenshot (installed-asset row)
