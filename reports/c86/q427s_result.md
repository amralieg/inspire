# q427s result (REQ-427)

REQ-427 FIXED-ON-DEV a41734327 origin/dev already satisfies the row: yes/no App, Dashboard, Lakebase, Genie flags per use case landed in a4599b87a, 45411b859, 0f56835a2 (REQ-427); the DBU half was withdrawn by Amr and removed (REQ-459). No code change needed. Local proof (prior session): backend/test/useCaseAssets.test.js 4/4, frontend/test/ui/useCaseAssets.test.mjs 1/1.
LIVE WALK: scratch release v1.6.2-rc.9 (dry-run build of a41734327) uploaded to my-aws, installer run 145577774097870, scratch App inspire-c98-q427, catalog amr_ali_cat. Walk and D-33 cleanup (App, schema) still to do.
WAITING 145577774097870 my-aws check installer run result, then walk the use-case rows at 1440x900 and 1280x800, then delete App inspire-c98-q427 and its schema
