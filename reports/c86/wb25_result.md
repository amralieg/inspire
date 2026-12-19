# wb25 result (REQ-549 REQ-556 REQ-558 REQ-559 REQ-586a REQ-587)

Base: origin/dev d3e8b1a94. Builder results read: q549, yreq556, q558, yreq559, yreq586a, yreq587 (all "already on dev", tests pass, no live walk done by them).
Progress: wheels via proxy (my-uae), dry-run release v1.6.2-rc.8 of d3e8b1a94 (leak scan 0 hits), installer job submitted on my-uae for scratch App inspire-c98-wb25, catalog amrali_wwi.
Fixture tables created: amrali_wwi.c98_wb25_src.{customers,orders,franchises}; franchises has NO date column (REQ-558 no-date case), orders and customers have dates.
Created resources (D-33, cleanup pending): App inspire-c98-wb25, schema amrali_wwi.c98_wb25_src, workspace folder /Users/amr.ali@databricks.com/c98wb25, installer run 950016003527727. Helper state: ~/c98w/wb25 (it/, settings ~/rcset_wb25.json, sql.py; python with SDK: ~/c98w/c104w85c1/venv/bin/python).
Walk plan: 549+559 journey_docs.mjs on a finished discovery of orders+customers (real PDF/PPTX bytes, use-case name/problem/solution/value, View/Download/Go to asset, value page); 558 Kinds/value step on franchises (no 422, no Retry, number vs SQL); 556 App permissions API (users CAN_USE only, no CAN_MANAGE grant); 586a installed notebooks thin + inspire_lib, tags preserved; 587 wizard shows both paths (Discover / Match), Classify, Links, Domains, Runs.
Code changes: 0 lines added/removed (src, tests).

WAITING 950016003527727 my-uae when the installer run ends: confirm App inspire-c98-wb25 RUNNING and its served asset hash, grant the walk SP and App SP on amrali_wwi.c98_wb25_src, start a Discover run on orders+customers, then walk the 6 rows at 1440x900 and 1280x800
