# wb24r2 live-walk proof (REQ-431 REQ-468 REQ-469 REQ-474 REQ-506 REQ-515)

Continues wb24r1. Build v1.6.2-rc.9 dry-run of origin/dev d3e8b1a94, scratch App inspire-c98-wb24 on my-aws (https://inspire-c98-wb24-7474654331476930.aws.databricksapps.com).
Run 812292163226241 FAILED (product behaviour correct, environment grant missing): attempt 1 W08_review showed 'You cannot read any table of this run' and POST /api/run/check 403; attempt 2 W03_data 'table not pickable ... walk identity cannot read it'. Root cause: the walk identity (inspire_test_nonadmin) lacked USE CATALOG on amr_ali_cat_02 and SELECT on amr_ali_cat_02.c20walk_scratch. Fixed by GRANT USE CATALOG (catalog) and GRANT USE SCHEMA, SELECT (schema) to it; SHOW GRANTS confirms. No product code change.
Cleanup (D-33) still to do: App inspire-c98-wb24, folder c98wb24, walks_wb24r1, walks_wb24r2, installer job.
REQ-431 BLOCKED d3e8b1a94 no e2e_matrix file on origin/dev (git ls-tree grep count 0): umbrella gate with no walkable check; yreq431 NOT-WALKABLE 3814bbfd0
REQ-468 BLOCKED d3e8b1a94 go-live timeline ask, no product behaviour to walk (yreq468 NOT-WALKABLE)
REQ-469 BLOCKED d3e8b1a94 customer-environment run, duplicate of REQ-478 (yreq469 DUPLICATE); not walkable on a scratch App
REQ-515 BLOCKED d3e8b1a94 duplicate of REQ-E2E-01/REQ-AUD-09, no S1-S10 definition on dev (yreq515 DUPLICATE)
REQ-506 BLOCKED d3e8b1a94 needs a built MVP App (Build MVP after discovery) and Amr's wireframe pick; next after REQ-474
REQ-474 WAITING 812292163226241 my-aws pending: discovery session from the start walk, then walk474.mjs at 1440x900 and 1280x800
WAITING 851271540085767 my-aws read results.json in /Workspace/Users/amr.ali@databricks.com/walks_wb24r2/wb24r2_20261219T091841Z for the session id, then submit walk474.mjs (--session <id>) at --vp desktop and laptop; then delete App inspire-c98-wb24, folder c98wb24, walks_wb24r1, walks_wb24r2, installer job (D-33)
