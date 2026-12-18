# q471s result (REQ-471, continuation of q471)

Step 1 (origin/dev 0ff89ebb9): REQ-471 is a verification ask ("test on my aws where ugw is enforced, test on other profiles too"), not a code defect. Fixes that came from earlier walks are on dev: cc12ddd8a, 119f6175d, 434dc2b8e, a74957e6c, d547f6d8a, 864e2af6a, 68ccfffbd, 7fdbca83c, 72dbe6b75. No new code change is needed before the walk.

REQ-471 PENDING scratch/c98_q471s 0ff89ebb9 build v1.6.2-rc.8 (dry-run release from origin/dev) installing on my-adp as App inspire-c98-q471s; installer run 956097335292747
Created for D-33 cleanup: App inspire-c98-q471s, schema/objects the installer makes in catalog amrali_semunity, workspace folder /Users/amr.ali@databricks.com/c98q471s.

REQ-471 PENDING scratch/c98_q471sr1 build v1.6.2-rc.8 installer run 956097335292747 TERMINATED:SUCCESS on my-adp; App inspire-c98-q471s RUNNING (https://inspire-c98-q471s-7405617889454112.12.azure.databricksapps.com); walk script app/scripts/live_walk/walk471.mjs (defaults endpoint envSkipsSetupWizard, then Data step catalog list, 1440x900 and 1280x800) submitted as run 90959777811355, results folder /Workspace/Users/amr.ali@databricks.com/c98q471s/q471sr1_20261218T134411Z
Created for D-33 cleanup: App inspire-c98-q471s, schema/objects the installer makes in catalog amrali_semunity, workspace folder /Users/amr.ali@databricks.com/c98q471s (walk results inside), job runs are submit-runs (no job objects).
REQ-471_desktop PASS scratch/c98_q471sr2 build v1.6.2-rc.8 (header in screenshot), App inspire-c98-q471s on my-adp, 1440x900: defaults endpoint skipped the wizard, Start New Discovery > Data > Let me choose listed 74 catalogs; 0 console errors, 0 page errors, no 4xx/5xx; shot shots/REQ-471_desktop.png; walk run 90959777811355
REQ-471_laptop PASS scratch/c98_q471sr2 build v1.6.2-rc.8, same App, 1280x800: same clicks, 74 catalogs, 0 console errors, no 4xx/5xx; shot shots/REQ-471_laptop.png; walk run 90959777811355
Note: walk471.mjs does not assert the served asset hash; build identity is the v1.6.2-rc.8 version in the page header (matches the installer's dry-run release). Hash not independently checked.
D-33 cleanup done on my-adp: App inspire-c98-q471s deleted (state DELETING), workspace folder /Users/amr.ali@databricks.com/c98q471s deleted (walk results exported before deletion), installer bundle folder for the App deleted. Catalog schema objects the installer made in the scratch catalog were not removed (not an App, job, alert, dashboard or Genie space; dropping them is skipped as a destructive step).
DONE 0eb64262c
