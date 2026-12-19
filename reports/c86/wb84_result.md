wb84 walk proof, dev 484920d7a, build v1.6.2-rc.8 (dry-run release of origin/dev), scratch App inspire-c98-wb84 on my-gcp, catalog c98_wk8_data.
Prior builder results read: REQ-415 and REQ-423 were NOT-WALKABLE with test runs (q415 run 399036589664830, q423 matrix fixture); REQ-432 and REQ-435 have walks (walk432.mjs, walk435.mjs on dev); REQ-427 walk427.mjs, builder reported a demo-discovery defect (no use cases in a fresh App).
Local state: work folder ~/c98w/wb84/it, settings ~/rcset_wb84.json, venv ~/c98w/wb84/venv (databricks-sdk), release staged at it/work/v1.6.2-rc.8.
Created so far (D-33 to delete): App inspire-c98-wb84 (my-gcp), workspace folder c98wb84 (my-gcp), installer schema in c98_wk8_data.
Rows REQ-415, REQ-423, REQ-427, REQ-432, REQ-435: not yet walked; installer is running.
WAITING 174293756130578 my-gcp when the installer run is SUCCESS: read the App URL from it/install.log or the run output, confirm no run of the App service principal is active, find or create a session with use cases, then submit walk427, walk432 and walk435 through submit_walk.py with --base /Workspace/Users/amr.ali@databricks.com/c98wb84/walks
