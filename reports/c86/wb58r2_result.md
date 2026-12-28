# wb58 result: live-walk proof for REQ-793..798 (branch scratch/c98_wb58, dev d3e8b1a94)
Build: dry-run v1.6.2-rc.8 of origin/dev d3e8b1a94 (0 leak hits), scratch App inspire-c98-wb58 on my-gcp, catalog c98_wk8_inst, install folder /Users/<me>/c98wb58/v1.6.2-rc.8.
Created so far (D-33 cleanup due): App inspire-c98-wb58, installer job run, workspace folder c98wb58.
Run 738334414881585 (my-gcp) FAILED, infrastructure: installer step_create_app_and_find_sp (inspire_setup.py:1473) got "Workspace has reached the maximum limit of 100 apps". Resubmitted once on my-aws (catalog amr_ali_cat_02, scratch App inspire-c98-wb58r1, folder c98wb58r1, same dev d3e8b1a94, release v1.6.2-rc.8 dry-run). The earlier my-gcp App/folder never got created (create failed).
Walk plan: REQ-793 scope amr_ali_cat (5,930 tables, 186 schemas on my-aws); REQ-795 table on the same catalog; REQ-796/797/798 need a no-access fixture.
wb58r2: installer run 3674439814849 SUCCESS on my-aws; App inspire-c98-wb58r1 RUNNING (SP client id 6314ef41-5f74-4940-9a64-4c18f4928178); App SP granted USE CATALOG, USE SCHEMA, SELECT, READ METADATA on amr_ali_cat (5909 tables, 185 schemas per SQL). Walk base /Workspace/Users/<me>/c98wb58r2walks.
Submitted walk793 run 815730239825562 (my-aws, scope amr_ali_cat); walk795 submitted next.
WAITING 815730239825562 my-aws read results.json in the walk folder, record REQ-793/795 rows, build no-access fixture for REQ-796/797/798, then D-33 cleanup
