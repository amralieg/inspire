# wk1234 (REQ-1234 High, REQ-585 R9)
Build: origin/dev 600fef800 plus e8cf5ca3f (regenerated thin notebooks; dev's inspire_discover/inspire_generate pinned a stale inspire_lib.py sha256, so release.py build refused dev as-is). Tag stamped v1.6.2-rc.9, assets reused from an earlier scratch draft (agent lib unchanged).
Target: my-gcp, scratch App inspire-c98-wk1234 (host masked), install schema c98_wk1234_inst, fixture schema c98_wk1234_fx (4 tables, read granted to account users), stage schema c98_wk1234_stage.
Installer run 886811171695224 (serverless, offline from the staged release files) is submitted; no job of the App's service principal could be running (the App did not exist before this install).
Walk script: app/scripts/live_walk/walk1234.mjs (commit e84212f86), not yet run.

REQ-1234-1440x900 BLOCKED not yet walked: installer run 886811171695224 still running
REQ-1234-1280x800 BLOCKED not yet walked: installer run 886811171695224 still running

Run 886811171695224 FAILED: App compute still STARTING after the installer 5 min give-up (App is ACTIVE now). Re-submitted the same installer notebook as run 555479614926218 on my-gcp.
Installer run 555479614926218 SUCCEEDED; App inspire-c98-wk1234 RUNNING/ACTIVE. Walk submitted as run 330898730149147 on my-gcp, results folder /Workspace/Users/amr.ali@databricks.com/walks/wk1234_20261218T015622Z.
REQ-1234-1440x900 PASS build v1.6.2-rc.9 (origin/dev 600fef800 + e8cf5ca3f), App https://inspire-c98-wk1234-<masked>.gcp.databricksapps.com on my-gcp, walk run 330898730149147: Get Started, Start New Discovery, Business Name, Next, Discover path, Next, chose 4 tables, Next to Classify (tree), Next pressed; wizard stayed open on step 5 Links; 0 console errors, 0 page errors, 0 4xx/5xx. Shots reports/c86/wk1234_shots/REQ-1234_1440_tree_before_next.png, REQ-1234_desktop.png
REQ-1234-1280x800 PASS same clicks and build, same run 330898730149147; wizard stayed open on step 5 Links; 0 console/page errors, 0 4xx/5xx. Shots reports/c86/wk1234_shots/REQ-1234_1280_tree_before_next.png, REQ-1234_laptop.png. Not verified: served asset hash vs build (walk does not log it; the page header shows v1.6.2-rc.9).
Cleanup D-33 done and re-checked (not-found errors): App inspire-c98-wk1234, workspace folder inspire-install-wk1234, schemas slim4.c98_wk1234_inst, _fx, _stage (with the staged volume). Created no jobs, alerts, dashboards or Genie spaces. Left in place: walk results folder under /Workspace/Users/amr.ali@databricks.com/walks (evidence, copied to the branch).
DONE PLACEHOLDER
