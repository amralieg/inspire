# kreq330 result (REQ-330)

Step 1: the fix is on origin/dev. e885ca4e7 (cr330, f12_genie_answer_test fail-first, v211) is contained in origin/dev (git branch -r --contains). origin/dev is 3814bbfd0. No new code change made.

Step 3 (live proof) continues from wk330c106r6 (origin/scratch/c98_wk330c106r6, 9c562587e): walk run 545293177452127 passed B01-B03; B04 ended "Building..." because the MVP build job run 538675474825756 (my-aws, task inspire_notebook) was still RUNNING.

Checked now: run 538675474825756 is still RUNNING after about 71 min (started 1797661553945 ms). The only use case offered, "Segment Customers by Value", reads customers (400 rows). REQ-330 asks for orders by payment method. If the run ends without an MVP App, rerun mvp.mjs with --uc set to a use case that reads orders.

REQ-330 FIXED origin/dev e885ca4e7 (fix landed; live walk not yet PASS/FAIL)

To delete at the end (D-33): App inspire-c98-wk330c106, schema amr_ali_cat.c98_wk330c106_inst, schema amr_ali_cat_02.c98_wk330c106_data, the MVP App/jobs/Genie space from the build, workspace folders walks_wk330c106r1, walks_wk330c106r2, c98wk330c106. Nothing created by this session.

Lines added/removed: src 0/0, tests 0/0.

Continuation (kreq330 session 2): run 538675474825756 (my-aws) is still RUNNING at 77 min (run_duration 4622045 ms, end_time 0). Not yet at the 90 min cancel threshold. No code change; REQ-330 FIXED on origin/dev e885ca4e7, live walk not yet PASS/FAIL.
Lines added/removed: src 0/0, tests 0/0.
WAITING 538675474825756 my-aws re-read B04 with mvp.mjs --session 1797659637118944260 --vp desktop --no-start (submit_walk.py, my-aws, --base /Workspace/Users/amr.ali@databricks.com/walks_wk330c106r2, -- before walk args); if Open MVP take the MVP App URL, run mvpapp_reqs.mjs --rows 330 --vp desktop then laptop with WALK_APP = that URL (SQL = 3000), then D-33 cleanup. If the run is still going after 90 min total (start 1797661553945 ms), cancel it and rerun with --uc on an orders use case.
