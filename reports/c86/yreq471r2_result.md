# yreq471r1 REQ-471
REQ-471 PASS-PRIOR origin/dev 3814bbfd0: fix landed earlier (merge 2c76dbdb6); earlier walks PASS on my-aws/my-gcp/my-adp (q471f1 result). Catalog-list code changed after the last walk (cancellable SHOW CATALOGS in ucReads.js), so a fresh walk of current dev is in progress. backend/test/c66CatalogListAhead.test.js passes (3/3, REQ-471). No code change, 0 lines added or removed.
Fresh walk: dry-run build v1.6.2-rc.7 of dev 3814bbfd0 on my-aws, scratch App inspire-c98-yreq471, installer run 38319989387360. Next: when SUCCESS, run walk471.mjs via submit_walk.py (--base /Workspace/..., '--' before walk args) at 1440x900 and 1280x800; then delete the App, job and schema (D-33).
Installer run 38319989387360 TERMINATED:SUCCESS on my-aws. Walk run 503499662849197 (walk471.mjs, both screens 1440x900 and 1280x800) submitted on my-aws against App inspire-c98-yreq471.
REQ-471_desktop PASS 1440x900, walk471.mjs run 503499662849197 on my-aws, App inspire-c98-yreq471 (dry-run v1.6.2-rc.7 of dev 3814bbfd0), 0 console errors, 0 page errors, no 4xx/5xx, 15 catalogs listed, shot shots/REQ-471_desktop.png in the walks_yreq471r1/yreq471r1_20261219T074902Z folder
REQ-471_laptop PASS 1280x800, same run and App, 0 console errors, 0 page errors, no 4xx/5xx, 15 catalogs listed, shot shots/REQ-471_laptop.png
REQ-471 PASS no code change (0 lines added or removed, src and tests); fix already on dev 3814bbfd0, live walk of current dev passes at both viewports.
Cleanup (D-33): App inspire-c98-yreq471 confirmed absent on my-aws (apps get: does not exist); no job named for yreq471 on my-aws; no schema with 471 in amr_ali_cat or amr_ali_cat_02, catalog c98_yreq471_inst does not exist. Nothing left to delete.
DONE e5a07954e
