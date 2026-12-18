# q471n result (REQ-471)

Step 1 (origin/dev 86ad7a2fa): REQ-471 is a verification ask ("test on my aws where ugw is enforced, test on other profiles too"), not a code defect. All fixes are on dev (merge 2c76dbdb6; earlier cc12ddd8a, 119f6175d, 434dc2b8e). Earlier results q471s, q471sr1, q471sr2: walked PASS at 1440x900 and 1280x800, but only on my-adp (Azure), and the served asset hash was not asserted. Missing: the walk on my-aws (UGW enforced) and a hash check. No code change needed.

REQ-471 PENDING scratch/c98_q471n build v1.6.2-rc.9-dry from dev 86ad7a2fa installing on my-aws as App inspire-c98-q471n in catalog amr_ali_cat; installer run 121606847179159
Created for D-33 cleanup: App inspire-c98-q471n, schema/objects the installer makes in catalog amr_ali_cat, workspace folder /Users/amr.ali@databricks.com/c98q471n.
WAITING 121606847179159 my-aws when the run is TERMINATED/SUCCESS, read ~/c98w/q471n/it/install.log, then submit walk471.mjs (submit_walk.py --profile my-aws --base /Workspace/Users/amr.ali@databricks.com/c98q471n -- ) at 1440x900 and 1280x800 and check served asset hash = build
