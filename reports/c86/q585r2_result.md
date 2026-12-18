# q585 REQ-585 (Medium feature)
Step 1: origin/dev 4b8715de2 already carries the code for all 10 items (items 1-10 merged 28 Nov 2026; R9 n-of-N label merged 43588c9bf on 16 Dec; REQ-1234 wizard fix cfd6e555e). No code change needed; the open part is the live walk.
Live proof: building and installing origin/dev as scratch App inspire-c98-q585 on my-aws.
WAITING build my-aws install scratch App from dev 4b8715de2, then walk
q585r1: build v1.6.2-rc.9 dry-run release from branch head 1eec674e0 (dev 4b8715de2 + docs); settings ~/rcset_q585r1.json (my-aws, catalog amr_ali_cat, App inspire-c98-q585); installer run 661050932250879 submitted 17:08Z. Created so far (D-33 cleanup due): App inspire-c98-q585, workspace folder c98q585.
q585r2: installer run 661050932250879 SUCCESS; App inspire-c98-q585 RUNNING (my-aws). Granted walk identity and App SP read on fixture schema amr_ali_cat_02.c98_q585_fx (tables customers, orders; created by me). First two walk submits used invalid --viewport names and were cancelled; the default runs desktop 1440x900 and laptop 1280x800.
Created (D-33 cleanup due): App inspire-c98-q585, workspace folder c98q585, schema amr_ali_cat_02.c98_q585_fx, walk runs workspace folders under /Workspace/Users/amr.ali@databricks.com/walks/q585r2_*. Ledger: c98w/q585r2/owned.txt.
WAITING 1050878553962706 my-aws export results from /Workspace/Users/amr.ali@databricks.com/walks/q585r2_20261218T171957Z (results.json, shots/), write one PASS|FAIL row per viewport for REQ-1234/REQ-585 R9, then owned_cleanup.py --execute the App and schema, then DONE
