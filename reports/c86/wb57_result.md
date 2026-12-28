# wb57 result (live-walk proof for REQ-782 784 787 788 790 792)
Build: dry-run installer of origin/dev 65ecc5d53 (v1.6.2-rc.9), installer run 280496595625285 SUCCESS, scratch App inspire-c98-wb57 on my-aws, fixture schema amr_ali_cat_02.c98_wb57_fx (3 tables).
Walk runs (my-aws): start journey 494567702922949 (creates a session and discovery run for 782/784/790); wizard rows 787 run 218075071949659, 788 run 849181315121950, 792 run 1084648104318093.
Not yet proven: all six rows. 782/784/790 need the finished discovery session from the start journey.
D-33 to clean at the end: App inspire-c98-wb57, schema amr_ali_cat_02.c98_wb57_fx, schema amr_ali_cat_02._inspire (installer), workspace folders c98wb57.
WAITING 494567702922949 my-aws read the four walk results folders under /Workspace/Users/amr.ali@databricks.com/c98wb57/walks, record 787/788/792, then read the session id and discovery run from the start walk and run walk782/walk784_790 with --session
