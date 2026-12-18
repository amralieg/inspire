# q150 result (REQ-150)

Step 1: origin/dev c9bb11549 already carries the REQ-150 fix (grant derivation unified under D-1935: d2da0870d, 91546cda3, de2a84660, c8f2292b8, 24c963254; ledger row says "live pending"). No code change needed on this branch.
Step 3: scratch release v1.6.2-rc.9 (dry-run build of dev c9bb11549) uploaded to the workspace; installer run 574129789629829 on my-adp submitted for scratch App inspire-c98-q150 (catalog amrali_semunity, workspace folder c98q150). Settings ~/rcset_q150.json, venv ~/c98w/q150/it/venv.
Live walk (MVP App with its service principal granted on its source table, title carries renamed name, 1440x900 and 1280x800) is still to do once the install is SUCCESS.

REQ-150 PENDING-LIVE c9bb11549 installer run 574129789629829 started 09:41Z, no walk yet

q150r1: installer run 574129789629829 TERMINATED:SUCCESS on my-adp (App inspire-c98-q150 ACTIVE, build v1.6.2-rc.9 from dev c9bb11549).
REQ-150 PENDING-LIVE discovery walk journey.mjs --phase start run 594725155751981 (tables samples.tpch.customer,orders; results /Workspace/Users/amr.ali@databricks.com/walks/q150r1_20261218T095158Z); MVP build and grant/banner check follow.

q150r2: walk run 594725155751981 TERMINATED:SUCCESS (J01..M01 desktop all PASS, 0 console errors, 0 bad responses, served assets index-CA-O_bUK.js, index-BHxzpTyg.css). Session id 1797587678571936763 read from results.json. Its discovery job run 133046871472013 (started 09:54Z) is still RUNNING on my-adp at 09:58Z, so the Review page has no use cases yet; the MVP walk cannot start.
REQ-150 PENDING-LIVE discovery run 133046871472013 running; MVP build, SP grant and banner check not yet done.
WAITING 133046871472013 my-adp when TERMINATED:SUCCESS submit_walk.py (--profile my-adp --app https://inspire-c98-q150-7405617889454112.12.azure.databricksapps.com --base /Workspace/Users/amr.ali@databricks.com/walks) mvp.mjs q150r2 -- --session 1797587678571936763 --vp desktop then --vp laptop; then check built App SP grant on its source table and no 'waiting for access' banner at 1440x900 and 1280x800; D-33 delete App inspire-c98-q150, its jobs, MVP App and any schema created

q150r3: discovery run 133046871472013 TERMINATED:SUCCESS on my-adp. Submitted MVP walk (desktop, 1440x900) run 17622535405626, results /Workspace/Users/amr.ali@databricks.com/walks/q150r3_20261218T101037Z.
REQ-150 PENDING-LIVE MVP desktop walk running; laptop walk, SP grant and banner check, D-33 cleanup not yet done.
WAITING 17622535405626 my-adp when TERMINATED:SUCCESS read results.json, then submit_walk.py (--profile my-adp --app https://inspire-c98-q150-7405617889454112.12.azure.databricksapps.com --base /Workspace/Users/amr.ali@databricks.com/walks) mvp.mjs q150r3 -- --session 1797587678571936763 --vp laptop; then check built App SP grant on its source table and no 'waiting for access' banner at 1440x900 and 1280x800; D-33 delete App inspire-c98-q150, its jobs, MVP App and any schema created
