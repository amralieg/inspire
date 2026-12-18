# q150r6 result (REQ-150)

Step 1: origin/dev c9bb11549 already carries the REQ-150 fix (grant derivation unified under D-1935: d2da0870d, 91546cda3, de2a84660, c8f2292b8, 24c963254; ledger row says "live pending"). No code change needed on this branch.
Step 3: scratch release v1.6.2-rc.9 (dry-run build of dev c9bb11549) uploaded to the workspace; installer run 574129789629829 on my-adp submitted for scratch App inspire-c98-q150 (catalog amrali_semunity, workspace folder c98q150). Settings ~/rcset_q150.json, venv ~/c98w/q150/it/venv.
Live walk (MVP App with its service principal granted on its source table, title carries renamed name, 1440x900 and 1280x800) is still to do once the install is SUCCESS.


q150r1: installer run 574129789629829 TERMINATED:SUCCESS on my-adp (App inspire-c98-q150 ACTIVE, build v1.6.2-rc.9 from dev c9bb11549).

q150r2: walk run 594725155751981 TERMINATED:SUCCESS (J01..M01 desktop all PASS, 0 console errors, 0 bad responses, served assets index-CA-O_bUK.js, index-BHxzpTyg.css). Session id 1797587678571936763 read from results.json. Its discovery job run 133046871472013 (started 09:54Z) is still RUNNING on my-adp at 09:58Z, so the Review page has no use cases yet; the MVP walk cannot start.

q150r3: discovery run 133046871472013 TERMINATED:SUCCESS on my-adp. Submitted MVP walk (desktop, 1440x900) run 17622535405626, results /Workspace/Users/amr.ali@databricks.com/walks/q150r3_20261218T101037Z.

q150r4: MVP desktop walk run 17622535405626 TERMINATED:SUCCESS (results /Workspace/Users/amr.ali@databricks.com/walks/q150r3_20261218T101037Z, session 1797587678571936763, 1440x900, 0 console errors, 0 bad responses).
B01_list_build_mvp PASS (3 Build MVP buttons, use case Merge Duplicate Customer Records)
B02_wizard PASS
B03_start PASS (Start Use Case MVP with Genie clicked)
B04_open_mvp FAIL walker timeout at 1541s: MVP cell still "Building…". Not a product failure yet: the MVP build job run 1115136786442148 (go/inspire - MVP - AI021UC001 Merge Duplicate Customer Records - v1, started 10:13Z) is still RUNNING (single notebook task inspire_notebook, 28 min at 10:41Z).
B05_mvp_page_data FAIL consequence of B04 (no build page to open)
B06_mvp_assets_green FAIL consequence of B04

q150r5: MVP build run 1115136786442148 TERMINATED:SUCCESS on my-adp. Submitted MVP desktop walk (1440x900) run 650430270422739, results /Workspace/Users/amr.ali@databricks.com/walks/q150r5_20261218T112230Z.

q150r6: desktop walk 650430270422739 TERMINATED:SUCCESS (results .../walks/q150r5_20261218T112230Z): B01 PASS, B02 PASS, B03 PASS, B04/B05/B06 FAIL. Root cause of the FAILs is the walker: with no --uc it picked the next Build MVP row (Group Customers for Balance Follow-Up), started a second MVP build (run 457488145516199, still RUNNING on my-adp at 11:54Z, 29 min), and waited on it; not a product failure. The first MVP (Merge Duplicate Customer Records, build run 1115136786442148) is already built.
Re-walk of the built MVP with --uc "Merge Duplicate Customer Records" --no-start (reads only, starts no build): desktop run 427689222433765 (results .../walks/q150r6desktop_20261218T115430Z), laptop run 108021358294707 (results .../walks/q150r6laptop_20261218T115445Z).
q150r7: runs 427689222433765 (desktop) and 108021358294707 (laptop) FAILED in 44s/41s, before mvp.mjs ran: "Cannot find module .../walk/pw/app/scripts/live_walk/mvp.mjs" (MODULE_NOT_FOUND). Root cause: submission error, not infra or product. submit_walk.py stages the live_walk folder as _scripts/, so the script argument must be the bare name "mvp.mjs"; q150r6 passed the repo path "app/scripts/live_walk/mvp.mjs". No code change needed (submit_walk.py usage line already says SCRIPT).
Resubmitted with bare name: desktop run 288011073887475 (results /Workspace/Users/amr.ali@databricks.com/walks/q150r7desktop_20261218T120020Z), laptop run 220547733266373 (results .../walks/q150r7laptop_20261218T120037Z), --uc "Merge Duplicate Customer Records" --no-start.
D-33 pending: delete App inspire-c98-q150, both MVP Apps, jobs, any schema; cancel stray MVP build run 457488145516199 (still RUNNING on my-adp, started by q150r5's walker) before deleting.
q150r8: q150r7 runs 288011073887475 (desktop) and 220547733266373 (laptop) TERMINATED:SUCCESS (results .../walks/q150r7desktop_20261218T120020Z, q150r7laptop_20261218T120037Z): B01 PASS, B04 PASS at 1440x900 and 1280x800 (Open MVP found, 0 console/page errors, 0 4xx/5xx); B05 and B06 FAIL at both: page read while the stray build run 457488145516199 (Group Customers) was still building ("1 MVP building now ... Genie build round 3"), so the empty-shell and not-green verdicts reflect that build, not the built Merge Duplicate Customer Records MVP. Stray run 457488145516199 is TERMINATED:SUCCESS, nothing to cancel.
Re-walk with the stray build finished (--no-start, bare script name): desktop run 472543198985162 (results .../walks/q150r8desktop_20261218T131352Z), laptop run 12938324410940 (results .../walks/q150r8laptop_20261218T131433Z).
MVP App for session 1797587678571936763 is inspire-live-walk-customer-5 (SP 1ab96246-450d-43c5-a859-423a72a791c0, compute ACTIVE). SP grant on samples.tpch.customer/orders could not be read by the CLI: "Principal 'Amr Ali' does not have READ METADATA on Table 'samples.tpch.customer'" (same for orders, schema, catalog); banner check comes from the re-walk page text.
B04_open_mvp PASS desktop 1440x900 and laptop 1280x800: Open MVP found at /#/build/1797587678571936763/AI021UC001, 0 console errors, 0 4xx/5xx; runs 472543198985162 (desktop, results .../walks/q150r8desktop_20261218T131352Z) and 12938324410940 (laptop, .../q150r8laptop_20261218T131433Z), app inspire-c98-q150, build rc.9
B05_mvp_page_data PASS both viewports: build summary reads "2 of 2 MVPs ready. All MVPs are built.", 2 Genie Agents, 2 Apps delivered; same runs; screenshots shots/B05_mvp_page_data_{desktop,laptop}_light.png in the results folders
B06_mvp_assets_green FAIL both viewports: "not green: Dashboard, Alert" (page has no 'Dashboard Published' and no 'Alert OK/Triggered/Not checked yet' text; App and Genie Agent matched). E2E-01 row, not the REQ-150 grant check. Repro: mvp.mjs --uc "Merge Duplicate Customer Records" --no-start; first files: app/scripts/live_walk/mvpChecks.mjs:25 (regexes) and the MVP assets block of the Build page in app/frontend/src.
REQ-150 PASS (banner): no 'waiting for access' text in the Build page at 1440x900 or 1280x800 after both MVPs built (mvpPageText of both runs); the fix itself is already on origin/dev c9bb11549 (D-1935 commits), no code change on this branch. Grant on samples.tpch.customer/orders not directly readable: CLI returned "Principal 'Amr Ali' does not have READ METADATA on Table 'samples.tpch.customer'" (same for orders, schema, catalog); the MVP built with 0 waiting_for_access status, which is the product's own grant verdict.
Stray run 457488145516199 was already TERMINATED:SUCCESS, nothing to cancel.
D-33 deleted on my-adp: Apps inspire-c98-q150 and inspire-live-walk-customer-5 (confirmed gone from apps list); jobs 5957124014967, 960140407619747 (MVP jobs), 576126607032205, 722942363073124 (app build jobs); Genie spaces 01f1fad2713c1a17833c057ad0de31f0 and 01f1fae2cc991d46aa612a834c9ee30c. No dashboard, alert or schema found for this session. Not mine, left alone: jobs 307096462151941 and 146889063855981, other sessions' Genie spaces.
NEXT-ACTION-NOTE: B06 is open for the coordinator (FAIL, not worked here).
DONE 10b380644
