REQ-771 step 1: origin/dev 032ed6416 already satisfies the row as recorded (Edit on a value opens the current number, how it was calculated, the formula, and Keep this number / Let me add manually / Recalculate). Landed in 7c645a603 and d95a0d930 (manual value missing number, owner or reason answers 400); both on dev.
Test on dev: app/frontend/test/ui/c33ValueEditPanel.ui.test.mjs 8/8 pass locally at 032ed6416.
Earlier live walk (c104w65r7): REQ-771 PASS at 1440x900 and 1280x800, run 917355395439714, build 4996fb67f. ValueEditPanel.jsx changed since (Save spinner, REQ-099), so a fresh walk on current dev is in progress.
Install: dry-run release v1.6.2-rc.7-dry from origin/dev 032ed6416, scratch App inspire-c98-g771 on my-gcp, installer run 605702015844450 submitted 12:54Z.
Not worked on: nothing else in the row; the walk itself waits on the install.
g771r1: run 605702015844450 on my-gcp FAILED at step_create_app_and_find_sp: "Workspace has reached the maximum limit of 100 apps" (infrastructure quota, not a product failure). Resubmitted once on my-aws (99 apps there) from the same dry-run release v1.6.2-rc.7-dry (origin/dev 032ed6416), catalog amr_ali_cat_02, scratch App inspire-c98-g771r1, workspace folder c98g771r1, settings ~/rcset_g771r1.json.
REQ-771 pending live walk at both viewports.
Not worked on: nothing else in the row; no product code change needed.
WAITING 16968456340202 my-aws when the installer run ends SUCCESS, submit submit_walk.py --profile my-aws --app <App URL of inspire-c98-g771r1> --base /Workspace/Users/amr.ali@databricks.com/walks walkc104w65.mjs g771r1 -- --session <run id with a calculated value> (REQ-771 rows only), record PASS/FAIL per viewport, then delete App inspire-c98-g771r1 and the c98g771r1 workspace folder (D-33) and write DONE
