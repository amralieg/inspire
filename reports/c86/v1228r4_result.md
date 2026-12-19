REQ-1228 BLOCKED-INCOMPLETE 56d14ea0e (origin/dev) no build, no install, no walk done; time budget (3600s) exceeded. Nothing claimed PASS.
Done: clone, branch scratch/c98_v1228 from origin/dev 56d14ea0e, my-gcp auth OK, settings ~/rcset_v1228.json (catalog c98_wk8_inst, warehouse 0f281dec3dec3a6f, app inspire-c98-v1228), wheel/assets build started (assets tar and manifest.json written in c98w/v1228/it/out; build_via_proxy.py had not exited when last checked).
Gap code located: app/frontend/src/components/PermissionRequired.jsx (Copy button line ~198, scrollable data-permission-box max-h-56 overflow-y-auto line ~180).
Next: rc_release.py --dry-run into work folder, drive_install.py as inspire-c98-v1228 on my-gcp, then a walk of the permission dialog (Copy clipboard text, scrollable box) at 1440x900 and 1280x800.
D-33: nothing created on the workspace yet (no App, job); nothing to delete.
REQ-1228 BLOCKED-INCOMPLETE build 5988d83 (dry-run v1.6.2-rc.8, leak scan 0 hits) installer run 355007715336438 on my-gcp submitted for scratch App inspire-c98-v1228; walk not yet done, nothing claimed PASS.
Note (L-fix 15:35Z): Preview/Validate/Repair/MVP of AI016UC001, AI016UC002, AI015UC001 skipped, BLOCKED on REQ-1481; REQ-1228 walk does not need them.
D-33: to delete before DONE: App inspire-c98-v1228 and workspace folder c98v1228 on my-gcp.
r2: run 355007715336438 on my-gcp FAILED, root cause infrastructure: "Workspace has reached the maximum limit of 100 apps" at step_create_app_and_find_sp. my-aws also at 100 apps; my-uae/my-adp barred. my-gcp had 99 at resubmit; rebuilt the dry-run release (work folder was lost on stop) and resubmitted the installer on my-gcp.
D-33: to delete before DONE: App inspire-c98-v1228 and workspace folder c98v1228 on my-gcp (nothing created by the failed run: the app create was refused).
r3: run 544862804697715 SUCCESS; App inspire-c98-v1228 RUNNING on my-gcp (build 5988d83, v1.6.2-rc.8). Walk script app/scripts/live_walk/walk1228.mjs (commit 15b487e93) submitted as run 1111970243021701 on my-gcp, results folder /Workspace/Users/amr.ali@databricks.com/walks_v1228r3/v1228r3_20261219T160851Z. REQ-1228 not yet walked, nothing claimed PASS.
D-33: to delete before DONE: App inspire-c98-v1228, workspace folder c98v1228, and the walks_v1228r3 folder on my-gcp.
r4: walk run 1111970243021701 on my-gcp SUCCESS, results read from the exported folder.
REQ-1228_1440x900 PASS build 5988d83 (v1.6.2-rc.8) App https://inspire-c98-v1228-8259555029405006.gcp.databricksapps.com run 1111970243021701 walk1228.mjs: opened permission dialog, clicked Copy (button showed Copied), clipboard text read back contains GRANT and the statement shown; 0 console errors, 0 page errors, no 4xx/5xx; shot reports/c86/shots/REQ-1228_1440x900.png
REQ-1228_1280x800 PASS same build and run, same clicks, same checks; shot reports/c86/shots/REQ-1228_1280x800.png
Caveats: the statement box held only 2 GRANT lines so it did not overflow; scroll was verified as capability only (computed overflow-y auto, log BOX_NOT_OVERFLOWING), scrolling itself was not exercised. Served assets index-DCl4bUAC.js / index-BHxzpTyg.css were logged but not compared with a local build hash. Viewports are the walker's desktop (1440x900) and laptop (1280x800).
D-33: deleted App inspire-c98-v1228, folders c98v1228 and walks_v1228r3 on my-gcp (verified gone). Nothing else created.
DONE 7102e7f70
