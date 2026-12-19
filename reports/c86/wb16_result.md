Build: dry-run installer of origin/dev d3e8b1a94 (tag v1.6.2-rc.9 dry), scratch App inspire-c98-wb16.
First install on my-gcp run 850537224665417 FAILED: "Failed to create app inspire-c98-wb16. Workspace 8259555029405006 has reached the maximum limit of 100 apps." (no App of mine to delete there; other Apps are not mine). Retried on my-aws (allowed by the PROFILE rule): installer run 699474290792001 submitted 08:38Z.
No row has been walked yet. Rows REQ-147, REQ-1470, REQ-179, REQ-197, REQ-210, REQ-223 get a PASS/FAIL/BLOCKED line after the install.
Created for D-33 cleanup: App inspire-c98-wb16 (my-aws), schema amr_ali_cat.c98_wb16_inst (my-aws), workspace folder c98wb16 on my-aws and my-gcp (uploads), installer jobs.
WAITING 699474290792001 my-aws when TERMINATED SUCCESS: take the App URL from install.log, submit smoke.mjs via submit_walk.py (--base /Workspace/Users/amr.ali@databricks.com/walks) on my-aws, then walk each row and clean up
