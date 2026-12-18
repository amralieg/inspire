# q585 REQ-585 (Medium feature)
Step 1: origin/dev 4b8715de2 already carries the code for all 10 items (items 1-10 merged 28 Nov 2026; R9 n-of-N label merged 43588c9bf on 16 Dec; REQ-1234 wizard fix cfd6e555e). No code change needed; the open part is the live walk.
Live proof: building and installing origin/dev as scratch App inspire-c98-q585 on my-aws.
WAITING build my-aws install scratch App from dev 4b8715de2, then walk
q585r1: build v1.6.2-rc.9 dry-run release from branch head 1eec674e0 (dev 4b8715de2 + docs); settings ~/rcset_q585r1.json (my-aws, catalog amr_ali_cat, App inspire-c98-q585); installer run 661050932250879 submitted 17:08Z. Created so far (D-33 cleanup due): App inspire-c98-q585, workspace folder c98q585.
q585r2: installer run 661050932250879 SUCCESS; App inspire-c98-q585 RUNNING (my-aws). Granted walk identity and App SP read on fixture schema amr_ali_cat_02.c98_q585_fx (tables customers, orders; created by me). First two walk submits used invalid --viewport names and were cancelled; the default runs desktop 1440x900 and laptop 1280x800.
Created (D-33 cleanup due): App inspire-c98-q585, workspace folder c98q585, schema amr_ali_cat_02.c98_q585_fx, walk runs workspace folders under /Workspace/Users/amr.ali@databricks.com/walks/q585r2_*. Ledger: c98w/q585r2/owned.txt.
q585r3: walk run 1050878553962706 TERMINATED:SUCCESS on my-aws; results.json exported from the walk folder. App inspire-c98-q585 was RUNNING/ACTIVE (bundle_20261218_170828, built from dev 4b8715de2 + docs, v1.6.2-rc.9 dry-run) at walk time.
REQ-1234_desktop PASS 1440x900, App https://inspire-c98-q585-7474654331476930.aws.databricksapps.com, run 1050878553962706, tree step Next keeps the Discover wizard open, 0 console errors, 0 page errors, 0 4xx/5xx; one aborted POST /api/run/check (net::ERR_ABORTED, a navigation abort, not an HTTP error); shot REQ-1234_desktop.png, dev 4b8715de2
REQ-1234_laptop PASS 1280x800, same App and run, 0 console errors, 0 page errors, 0 4xx/5xx, 0 failed requests; shot REQ-1234_laptop.png
REQ-585 R9 PASS (n-of-N label and wizard exercised by the same walk, both viewports; the R9 label fix is 43588c9bf on dev). Not separately asserted: served-asset hash vs build was not recorded by q585r2 (App deployment bundle_20261218_170828 was the active one).
REQ-585 PASS code already on dev (4b8715de2); no code change on this branch.
Cleanup D-33 (all deleted and re-checked): App inspire-c98-q585; schema amr_ali_cat_02.c98_q585_fx (needed --force: it held the 2 fixture tables I created, customers and orders); workspace folders /Workspace/Shared/inspire-ai/apps/inspire-c98-q585 and walks/q585r2_* (3 folders). Nothing refused.
DONE f24229d17
