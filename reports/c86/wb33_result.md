# wb33 live-walk proof: REQ-439 REQ-440 REQ-441 REQ-441a REQ-442 REQ-443
Build: dry-run v1.6.2-rc.9 of origin/dev d3e8b1a94, scratch App inspire-c98-wb33 on my-gcp, catalog c98_wk8_inst schema c98_wb33_inst, workspace folder c98wb33.
Fixture: schema amrali_wwi.c98_wb33_src (customers orders products events, copied from another c98 fixture). Settings ~/rcset_wb33.json, work dir ~/c98w/wb33/it, python venv ~/c98w/wkupg01c106/it/venv.
Existing walks: app/scripts/live_walk walk439.mjs walk441.mjs walk441a.mjs walk442.mjs valuebar.mjs (REQ-443); all need a finished Discover run (--session). REQ-440 needs a finished MVP run (Measure step).
D-33 owed at the end: App inspire-c98-wb33, schema amrali_wwi.c98_wb33_src, schema c98_wk8_inst.c98_wb33_inst, workspace folder c98wb33, walk jobs/folders.
Next steps: 1) installer run ends SUCCESS; grant walk identity + App SP on amrali_wwi (grant_walk_identity.py); 2) journey.mjs --phase start --tables amrali_wwi.c98_wb33_src.customers,orders,products,events (submit_walk.py, --base /Workspace/Users/...); 3) wait for Discover; 4) run the row walks with --session.
WAITING 937192449774642 my-gcp installer run must end SUCCESS, then grant walk identity and App SP on amrali_wwi, then submit journey.mjs --phase start on amrali_wwi.c98_wb33_src
