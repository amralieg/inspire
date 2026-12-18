# q471s result (REQ-471, continuation of q471)

Step 1 (origin/dev 0ff89ebb9): REQ-471 is a verification ask ("test on my aws where ugw is enforced, test on other profiles too"), not a code defect. Fixes that came from earlier walks are on dev: cc12ddd8a, 119f6175d, 434dc2b8e, a74957e6c, d547f6d8a, 864e2af6a, 68ccfffbd, 7fdbca83c, 72dbe6b75. No new code change is needed before the walk.

REQ-471 PENDING scratch/c98_q471s 0ff89ebb9 build v1.6.2-rc.8 (dry-run release from origin/dev) installing on my-adp as App inspire-c98-q471s; installer run 956097335292747
Created for D-33 cleanup: App inspire-c98-q471s, schema/objects the installer makes in catalog amrali_semunity, workspace folder /Users/amr.ali@databricks.com/c98q471s.

REQ-471 PENDING scratch/c98_q471sr1 build v1.6.2-rc.8 installer run 956097335292747 TERMINATED:SUCCESS on my-adp; App inspire-c98-q471s RUNNING (https://inspire-c98-q471s-7405617889454112.12.azure.databricksapps.com); walk script app/scripts/live_walk/walk471.mjs (defaults endpoint envSkipsSetupWizard, then Data step catalog list, 1440x900 and 1280x800) submitted as run 90959777811355, results folder /Workspace/Users/amr.ali@databricks.com/c98q471s/q471sr1_20261218T134411Z
Created for D-33 cleanup: App inspire-c98-q471s, schema/objects the installer makes in catalog amrali_semunity, workspace folder /Users/amr.ali@databricks.com/c98q471s (walk results inside), job runs are submit-runs (no job objects).
WAITING 90959777811355 my-adp when the run is TERMINATED, export /Workspace/Users/amr.ali@databricks.com/c98q471s/q471sr1_20261218T134411Z (results.json, shots/, walk.log), check served asset hash = build, record PASS/FAIL per viewport row with the screenshot names, then delete App inspire-c98-q471s and the workspace folder (D-33) and write DONE <sha>
