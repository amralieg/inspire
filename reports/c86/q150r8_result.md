# q150r6 result (REQ-150)

Step 1: origin/dev c9bb11549 already carries the REQ-150 fix (grant derivation unified under D-1935: d2da0870d, 91546cda3, de2a84660, c8f2292b8, 24c963254; ledger row says "live pending"). No code change needed on this branch.
Step 3: scratch release v1.6.2-rc.9 (dry-run build of dev c9bb11549) uploaded to the workspace; installer run 574129789629829 on my-adp submitted for scratch App inspire-c98-q150 (catalog amrali_semunity, workspace folder c98q150). Settings ~/rcset_q150.json, venv ~/c98w/q150/it/venv.
Live walk (MVP App with its service principal granted on its source table, title carries renamed name, 1440x900 and 1280x800) is still to do once the install is SUCCESS.

REQ-150 PENDING-LIVE c9bb11549 installer run 574129789629829 started 09:41Z, no walk yet

q150r1: installer run 574129789629829 TERMINATED:SUCCESS on my-adp (App inspire-c98-q150 ACTIVE, build v1.6.2-rc.9 from dev c9bb11549).
REQ-150 PENDING-LIVE discovery walk journey.mjs --phase start run 594725155751981 (tables samples.tpch.customer,orders; results /Workspace/Users/amr.ali@databricks.com/walks/q150r1_20261218T095158Z); MVP build and grant/banner check follow.

q150r2: walk run 594725155751981 TERMINATED:SUCCESS (J01..M01 desktop all PASS, 0 console errors, 0 bad responses, served assets index-CA-O_bUK.js, index-BHxzpTyg.css). Session id 1797587678571936763 read from results.json. Its discovery job run 133046871472013 (started 09:54Z) is still RUNNING on my-adp at 09:58Z, so the Review page has no use cases yet; the MVP walk cannot start.
REQ-150 PENDING-LIVE discovery run 133046871472013 running; MVP build, SP grant and banner check not yet done.

q150r3: discovery run 133046871472013 TERMINATED:SUCCESS on my-adp. Submitted MVP walk (desktop, 1440x900) run 17622535405626, results /Workspace/Users/amr.ali@databricks.com/walks/q150r3_20261218T101037Z.
REQ-150 PENDING-LIVE MVP desktop walk running; laptop walk, SP grant and banner check, D-33 cleanup not yet done.

q150r4: MVP desktop walk run 17622535405626 TERMINATED:SUCCESS (results /Workspace/Users/amr.ali@databricks.com/walks/q150r3_20261218T101037Z, session 1797587678571936763, 1440x900, 0 console errors, 0 bad responses).
B01_list_build_mvp PASS (3 Build MVP buttons, use case Merge Duplicate Customer Records)
B02_wizard PASS
B03_start PASS (Start Use Case MVP with Genie clicked)
B04_open_mvp FAIL walker timeout at 1541s: MVP cell still "Building…". Not a product failure yet: the MVP build job run 1115136786442148 (go/inspire - MVP - AI021UC001 Merge Duplicate Customer Records - v1, started 10:13Z) is still RUNNING (single notebook task inspire_notebook, 28 min at 10:41Z).
B05_mvp_page_data FAIL consequence of B04 (no build page to open)
B06_mvp_assets_green FAIL consequence of B04
REQ-150 PENDING-LIVE: MVP build still running; SP grant on source table, banner check at 1440x900 and 1280x800, D-33 cleanup not yet done.

q150r5: MVP build run 1115136786442148 TERMINATED:SUCCESS on my-adp. Submitted MVP desktop walk (1440x900) run 650430270422739, results /Workspace/Users/amr.ali@databricks.com/walks/q150r5_20261218T112230Z.
REQ-150 PENDING-LIVE: desktop walk running; laptop walk, SP grant on samples.tpch source table, banner check, D-33 cleanup not yet done.

q150r6: desktop walk 650430270422739 TERMINATED:SUCCESS (results .../walks/q150r5_20261218T112230Z): B01 PASS, B02 PASS, B03 PASS, B04/B05/B06 FAIL. Root cause of the FAILs is the walker: with no --uc it picked the next Build MVP row (Group Customers for Balance Follow-Up), started a second MVP build (run 457488145516199, still RUNNING on my-adp at 11:54Z, 29 min), and waited on it; not a product failure. The first MVP (Merge Duplicate Customer Records, build run 1115136786442148) is already built.
Re-walk of the built MVP with --uc "Merge Duplicate Customer Records" --no-start (reads only, starts no build): desktop run 427689222433765 (results .../walks/q150r6desktop_20261218T115430Z), laptop run 108021358294707 (results .../walks/q150r6laptop_20261218T115445Z).
REQ-150 PENDING-LIVE: SP grant on samples.tpch source table and the banner check still to do after both walks; D-33 cleanup (App inspire-c98-q150, MVP App(s), jobs incl. run 457488145516199's job, schema) not yet done.
q150r7: runs 427689222433765 (desktop) and 108021358294707 (laptop) FAILED in 44s/41s, before mvp.mjs ran: "Cannot find module .../walk/pw/app/scripts/live_walk/mvp.mjs" (MODULE_NOT_FOUND). Root cause: submission error, not infra or product. submit_walk.py stages the live_walk folder as _scripts/, so the script argument must be the bare name "mvp.mjs"; q150r6 passed the repo path "app/scripts/live_walk/mvp.mjs". No code change needed (submit_walk.py usage line already says SCRIPT).
Resubmitted with bare name: desktop run 288011073887475 (results /Workspace/Users/amr.ali@databricks.com/walks/q150r7desktop_20261218T120020Z), laptop run 220547733266373 (results .../walks/q150r7laptop_20261218T120037Z), --uc "Merge Duplicate Customer Records" --no-start.
REQ-150 PENDING-LIVE: B04-B06 re-walk, SP grant on samples.tpch source table and banner check at 1440x900 and 1280x800 still to do.
D-33 pending: delete App inspire-c98-q150, both MVP Apps, jobs, any schema; cancel stray MVP build run 457488145516199 (still RUNNING on my-adp, started by q150r5's walker) before deleting.
q150r8: q150r7 runs 288011073887475 (desktop) and 220547733266373 (laptop) TERMINATED:SUCCESS (results .../walks/q150r7desktop_20261218T120020Z, q150r7laptop_20261218T120037Z): B01 PASS, B04 PASS at 1440x900 and 1280x800 (Open MVP found, 0 console/page errors, 0 4xx/5xx); B05 and B06 FAIL at both: page read while the stray build run 457488145516199 (Group Customers) was still building ("1 MVP building now ... Genie build round 3"), so the empty-shell and not-green verdicts reflect that build, not the built Merge Duplicate Customer Records MVP. Stray run 457488145516199 is TERMINATED:SUCCESS, nothing to cancel.
Re-walk with the stray build finished (--no-start, bare script name): desktop run 472543198985162 (results .../walks/q150r8desktop_20261218T131352Z), laptop run 12938324410940 (results .../walks/q150r8laptop_20261218T131433Z).
MVP App for session 1797587678571936763 is inspire-live-walk-customer-5 (SP 1ab96246-450d-43c5-a859-423a72a791c0, compute ACTIVE). SP grant on samples.tpch.customer/orders could not be read by the CLI: "Principal 'Amr Ali' does not have READ METADATA on Table 'samples.tpch.customer'" (same for orders, schema, catalog); banner check comes from the re-walk page text.
REQ-150 PENDING-LIVE: B05/B06 re-walk, grant/banner verdict, D-33 cleanup not yet done.
WAITING 472543198985162,12938324410940 my-adp when both TERMINATED:SUCCESS read results.json (B05-B06 desktop and laptop, mvpPageText has no 'waiting for access'); then D-33 delete App inspire-c98-q150, MVP App inspire-live-walk-customer-5, their jobs (job-ai021uc001/002 and the Group Customers job) and any schema created
