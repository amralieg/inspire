# c104w80 (REQ-427, REQ-432, REQ-433, REQ-434)
Time budget used up before any install or live walk. No app code changed (0 lines added or removed in src and tests).

REQ-433 PASS-as-superseded (not a live walk): Amr removed the refine banner under REQ-523 (dev 4564a0253, merge 90136e666); an earlier live check (c104w34, branch scratch/c98_c104w34) saw POST /api/inspire/score-refine answer 404 on an installed build. The row should be closed as superseded, not built.
REQ-427 BLOCKED not walked. Dev has the Yes/No asset line (UseCaseAssets.jsx, route GET /api/inspire/implement/usecase-assets); the DBU half was dropped by Amr under REQ-459. Last live walk (q427sr6, scratch/c98_q427sr6) FAILED: no [data-use-case-assets] element on the Review page although the route answered 200. Next step: probe ResultsPage.jsx:528-536 and 1369 (assetFlags set from data.use_cases, assetFlags[tid]) against the served bundle on an installed build.
REQ-432 BLOCKED not walked. Dev holds the value box on the card (commits 020657e9c, 612f43ff3); no live result found for it on any branch.
REQ-434 BLOCKED not walked. Last live walk (scratch/c98_q434nr6): CARD, DRAWER, EXPORT PASS at both viewports; DIALOG FAIL (0 disclaimer elements after Next up to 8 times). Product code already has the note in valueWizard/StepSave.jsx:43; first look: CalculateValueDialog.jsx step gating and walk434.mjs lines 38-52.

Setup done: clone from mirror, branch from origin/dev, ~/rcset_c104w80.json, wheels built into it/out. Not done: rc_release dry-run, install, wizard-skip proof.
Fixture: schema create succeeded; all four CTAS statements failed (Spark rejects a column list in CREATE TABLE AS SELECT; fix: CREATE TABLE then INSERT). Schema amrali_wwi.c98_c104w80_src dropped (mine). No App, job or other asset was created, so D-33 has nothing else to delete.
BLOCKED time budget exhausted before install; continue from the steps above on a fresh session

## c104w80c1 continuation (no app code changed: 0 lines added or removed in src and tests)
REQ-427 BLOCKED not walked yet: needs the finished Discover run below.
REQ-432 BLOCKED not walked yet: same.
REQ-433 PASS-as-superseded (row copied above; removed by Amr under REQ-523).
REQ-434 BLOCKED not walked yet: same.
Done this session: dry-run release v1.6.2-rc.9-dry of fb734c9a4 built (leak scan 0 hits) and installed on scratch App inspire-c98-c104w80c1 on my-aws (installer run 823271259992907 SUCCESS, App RUNNING, https://inspire-c98-c104w80c1-7474654331476930.aws.databricksapps.com). Fixture schema amr_ali_cat.c98_c104w80c1_src with customers, orders, products, events created (200/120/60/200 rows). Walk journey.mjs --phase start submitted as run 364808254604397; results folder /Workspace/Users/amr.ali@databricks.com/c98c104w80c1/walks/c104w80c1_20261219T061001Z (not yet read; wizard-skip proof pending).
Settings file ~/rcset_c104w80c1.json; venv and logs in ~/c98w/c104w80c1/it. D-33 cleanup pending (App inspire-c98-c104w80c1, schema c98_c104w80c1_src).
WAITING 364808254604397 my-aws read results.json in the results folder for the session id and wizard-skip proof, then run walk427/walk432/walk434 with --session at 1440x900 and 1280x800, then D-33 cleanup

## c104w80c1r1 continuation (no app code changed: 0 lines added or removed in src and tests)
Run 364808254604397 failed: infrastructure was fine, product install gap. Journey W01/W02 PASS, W03_data FAIL: the App service principal could not read the fixture schema (it only held BROWSE, USE CATALOG, CREATE SCHEMA on the install catalog, no schema SELECT). Fix (my own scratch schema, brief allows GRANT on scratch): GRANT USE SCHEMA, SELECT on schema c98_c104w80c1_src to the App service principal; verified with SHOW GRANTS.
No walk432 script exists in app/scripts/live_walk (only walk427, walk434): REQ-432 needs a walk written or a row check inside journey review phase.
Resubmitted journey --phase start as run 234523365696621 on my-aws (results folder /Workspace/Users/amr.ali@databricks.com/c98c104w80c1r1/c104w80c1r1_20261219T065310Z).
REQ-427 BLOCKED not walked yet. REQ-432 BLOCKED not walked yet. REQ-433 PASS-as-superseded. REQ-434 BLOCKED not walked yet.
D-33 pending: App inspire-c98-c104w80c1, schema amr_ali_cat.c98_c104w80c1_src (on my-aws).
WAITING 234523365696621 my-aws read results.json in the results folder for JOURNEY_SESSION and the Discover run id; once the run finishes run walk427/walk434 (and a REQ-432 check) with --session at 1440x900 and 1280x800, then D-33 cleanup

## c104w80c1r2 continuation (app code unchanged; added scripts/live_walk/walk432.mjs and test/walk432.test.mjs: 62 lines added, 0 removed)
Run 234523365696621 SUCCESS: journey W01-W09 and M01 all PASS at 1440x900 (0 console errors, 0 bad responses); the wizard was skipped on the installed build (Home and Start pages loaded straight, no setup step). Session 1797663327038750784, Discover run 698840633880950 launched at 06:56Z on my-aws and is still RUNNING (task inspire_notebook, 07:00Z), so there are no use cases to walk yet.
Wrote walk432.mjs (REQ-432 row check: verb, amount, Per year on the card, or the Calculate button that opens a dialog) with a dry-run test. The dry-run test needs Playwright from app/frontend (node_modules not installed here); under the serverless node CI hold it is proven on GitHub CI, not run here.
REQ-427 BLOCKED not walked yet (needs the finished Discover run). REQ-432 BLOCKED not walked yet. REQ-433 PASS-as-superseded. REQ-434 BLOCKED not walked yet.
D-33 pending: App inspire-c98-c104w80c1, schema amr_ali_cat.c98_c104w80c1_src (on my-aws).
WAITING 698840633880950 my-aws when the Discover run ends, submit walk427, walk432, walk434 with --session 1797663327038750784 (each at 1440x900 and 1280x800) via submit_walk.py --base /Workspace/Users/amr.ali@databricks.com/c98c104w80c1r2 on App https://inspire-c98-c104w80c1-7474654331476930.aws.databricksapps.com, then D-33 cleanup

## c104w80c1r3 continuation (app code unchanged: 0 lines added or removed in src and tests)
Discover run 698840633880950 SUCCESS on my-aws. Submitted walk427, walk432, walk434 (each runs 1440x900 and 1280x800) with --session 1797663327038750784 on the scratch App: runs 461361175984976 (427), 605737452654864 (432), 302487944839622 (434) on my-aws; results folders under /Workspace/Users/amr.ali@databricks.com/c98c104w80c1r3/c104w80c1r3_<REQ>_*.
REQ-427 BLOCKED not walked yet. REQ-432 BLOCKED not walked yet. REQ-433 PASS-as-superseded. REQ-434 BLOCKED not walked yet.
D-33 pending: App inspire-c98-c104w80c1, schema amr_ali_cat.c98_c104w80c1_src (on my-aws).
WAITING 461361175984976,605737452654864,302487944839622 my-aws read each results folder (results.json, shots) for PASS/FAIL per row and viewport, record rows, then D-33 cleanup
