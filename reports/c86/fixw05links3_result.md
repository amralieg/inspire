# fixw05links3 (High C90-W05-LINKS, rows W03-W09)
Runs 891972449737109 (1440x900) and 345412849411900 (1280x800) on my-gcp both FAILED at W03: App asset hash index-B89Kfxt_.js / index-DW2VG1eW.css / ImplementWizard-DhFHSPka.css (= installed dev build c048bab06); J01, J02, W01, W02 PASS on both with no console errors and no 4xx/5xx; screenshots in /Workspace/Users/amr.ali@databricks.com/walks/w05l2desktop_20261216T000221Z/shots and w05l2laptop_20261216T000238Z/shots.
Root cause: NOT an App defect. The walk signs in as a service principal (secret scope inspire_walk) that held USE_SCHEMA on c78_walkdev.c90_w05 but no privilege on its tables; Unity Catalog lists only tables a principal holds a privilege on, so the Data step opened the schema and showed no table rows (GET /api/tables/c78_walkdev/c90_w05 returns all 4, pickable, for the owner in 1.8 s). The row then waited on a checkbox that never rendered (locator timeout 20 s). Fix: fixture grant, SELECT on the 4 tables to the walk principal (no code change, so no fail-first test applies; tablesGuard test from fixw05links2 stands).
Rerun with the grant: desktop run 263897335479081, laptop run 671313246520492 (folders /Workspace/Users/amr.ali@databricks.com/walks/w05l3desktop_20261216T001310Z and w05l3laptop_20261216T001326Z).
W03 FAIL(run 891972449737109/345412849411900, cause above; rerun pending)
W04 BLOCKED(earlier row W03 failed; rerun pending)
W05 BLOCKED(earlier row W03 failed; rerun pending)
W06 BLOCKED(earlier row W03 failed; rerun pending)
W07 BLOCKED(earlier row W03 failed; rerun pending)
W08 BLOCKED(earlier row W03 failed; rerun pending)
W09 BLOCKED(earlier row W03 failed; rerun pending)
Not worked on: other REQ rows, Medium or lower issues.
Cleanup owed (D-33), after the rerun: App inspire-c90-w05links; folder /Users/amr.ali@databricks.com/inspire-install-c90-w05links; schemas c78_walkdev.c90_w05 and amrali_cat.c90_w05_tmp; installer schema amrali_cat._inspire if this install created it; walk folders /Workspace/Users/amr.ali@databricks.com/walks/w05l2* and w05l3*; any job the W09 launch creates; local /home/amr.ali/c90/fixw05links*.
WAITING 263897335479081 and 671313246520492: when TERMINATED read results.json in the w05l3 folders, record W03-W09 per viewport, push, run cleanup.
