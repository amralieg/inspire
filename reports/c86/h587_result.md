# h587 result (REQ-587)

Base: origin/dev c873f7c8a. Earlier attempts read: wb25r2 (newest, WAITING), wb25r1, wb25. Code changes: 0 lines added/removed (src, tests); origin/dev already carries the REQ-587 wizard work (git log origin/dev --grep REQ-587; e.g. a25e3d0d9, c24391c90, 3b055444d).
Step 1: wizard part is on dev. Live evidence from the inherited scratch App inspire-c98-wb25 (my-uae, build v1.6.2-rc.8 of d3e8b1a94): wizard W01-W09 at 1440x900 PASS (run 810538258116186) and 1280x800 PASS (run 1032192328735044), 0 console errors, 0 4xx/5xx. Not yet proven: Runs page and Match run (review walks below).
Inherited runs on my-uae at 10:44Z: review desktop 673378637543260 RUNNING 84 min, review laptop 863331795041971 RUNNING 83 min (walk task has no result files yet), docs 539633671476572 SUCCESS (REQ-549/559, not mine), franchises 764227412222177 FAILED (REQ-558, not mine).
D-33 list (nothing deleted yet, the review walks still use them): App inspire-c98-wb25, schema amrali_wwi.c98_wb25_src, folder /Users/amr.ali@databricks.com/c98wb25, Discover jobs of sessions 1797670164564111824, 1797670506845996684, the franchises session.

REQ-587 PARTIAL dev-based d3e8b1a94 wizard PASS 1440x900 + 1280x800 (see above); Runs page + Match run pending runs 673378637543260 and 863331795041971
WAITING 673378637543260 my-uae when runs 673378637543260 and 863331795041971 end: export results.json and shots from /Users/amr.ali@databricks.com/c98wb25/walks/wb25r2rv_20261219T091818Z and ..rvl_20261219T091923Z, write REQ-587 PASS/FAIL (Runs page, Match run) at both viewports, then D-33 cleanup (App, schema, folder, jobs); if a run is still RUNNING past 2h, cancel it and resubmit the review walk on my-uae
