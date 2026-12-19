REQ-771 step 1: origin/dev 032ed6416 already satisfies the row as recorded (Edit on a value opens the current number, how it was calculated, the formula, and Keep this number / Let me add manually / Recalculate). Landed in 7c645a603 and d95a0d930 (manual value missing number, owner or reason answers 400); both on dev.
Test on dev: app/frontend/test/ui/c33ValueEditPanel.ui.test.mjs 8/8 pass locally at 032ed6416.
Earlier live walk (c104w65r7): REQ-771 PASS at 1440x900 and 1280x800, run 917355395439714, build 4996fb67f. ValueEditPanel.jsx changed since (Save spinner, REQ-099), so a fresh walk on current dev is in progress.
Install: dry-run release v1.6.2-rc.7-dry from origin/dev 032ed6416, scratch App inspire-c98-g771 on my-gcp, installer run 605702015844450 submitted 12:54Z.
Not worked on: nothing else in the row; the walk itself waits on the install.
g771r1: run 605702015844450 on my-gcp FAILED at step_create_app_and_find_sp: "Workspace has reached the maximum limit of 100 apps" (infrastructure quota, not a product failure). Resubmitted once on my-aws (99 apps there) from the same dry-run release v1.6.2-rc.7-dry (origin/dev 032ed6416), catalog amr_ali_cat_02, scratch App inspire-c98-g771r1, workspace folder c98g771r1, settings ~/rcset_g771r1.json.
REQ-771 pending live walk at both viewports.
Not worked on: nothing else in the row; no product code change needed.
g771r2: installer run 16968456340202 SUCCESS on my-aws; App inspire-c98-g771r1 RUNNING. No session of this install held a calculated value, so the walk used the existing completed session 1797685148421567050 of the same App (read only, never pressed Accept).
REQ-771 PASS desktop 1440x900 Edit value on a use case opens the panel with Keep this number / Let me add manually / Recalculate; formula bar under title on all 9 wizard steps; console 0, page errors 0 | walk run 189624121332337 my-aws, build v1.6.2-rc.7-dry of origin/dev 032ed6416, App https://inspire-c98-g771r1-7474654331476930.aws.databricksapps.com, results /Workspace/Users/amr.ali@databricks.com/walks/g771r2_20261219T131540Z (shot REQ-771_desktop.png)
REQ-771 PASS laptop 1280x800 same clicks and checks, 9 steps, console 0, page errors 0 | same run (shot REQ-771_laptop.png)
Bonus rows in the same walk (not this task): REQ-772, REQ-773, REQ-774 PASS at both viewports.
Not checked: served asset hash vs build was not separately recorded by the walk script; 4xx/5xx beyond the script's console and page error counts.
D-33: deleted App inspire-c98-g771r1 and workspace folder c98g771r1 on my-aws (both confirmed gone). No jobs, alerts, dashboards or Genie spaces named g771 remain. Kept the walk result folders g771r2 and g771r2p under walks/ as evidence.
Code change: none (lines added/removed src 0/0, tests 0/0).
DONE 3da96e2cb9403d1fd9308eec349edc6792378da8
