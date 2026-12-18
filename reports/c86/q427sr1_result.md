# q427s result (REQ-427)

REQ-427 FIXED-ON-DEV a41734327 origin/dev already satisfies the row: yes/no App, Dashboard, Lakebase, Genie flags per use case landed in a4599b87a, 45411b859, 0f56835a2 (REQ-427); the DBU half was withdrawn by Amr and removed (REQ-459). No code change needed. Local proof (prior session): backend/test/useCaseAssets.test.js 4/4, frontend/test/ui/useCaseAssets.test.mjs 1/1.
LIVE WALK: scratch release v1.6.2-rc.9 (dry-run build of a41734327) uploaded to my-aws, installer run 145577774097870, scratch App inspire-c98-q427, catalog amr_ali_cat. Walk and D-33 cleanup (App, schema) still to do.
INSTALL PASS 145577774097870 my-aws TERMINATED:SUCCESS, scratch App inspire-c98-q427 RUNNING, build a41734327 (v1.6.2-rc.9 dry-run). Use-case rows only render on a Results page with a session, so a demo build was started to get one: walk run 711515785005562 (walk1396a, my-aws).
Walk script app/scripts/live_walk/walk427.mjs added (checks 4 asset cells Yes/No per row, both viewports).
WAITING 711515785005562 my-aws read DEMO_START session id and inspire_run_id from the run output, wait for the discovery run, then submit walk427.mjs --session <id> at 1440x900 and 1280x800, then delete App inspire-c98-q427, its schema and the demo data
