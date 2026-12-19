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

## c104w80c1r1 continuation (no app code changed: 0 lines added or removed in src and tests)
Run 364808254604397 failed: infrastructure was fine, product install gap. Journey W01/W02 PASS, W03_data FAIL: the App service principal could not read the fixture schema (it only held BROWSE, USE CATALOG, CREATE SCHEMA on the install catalog, no schema SELECT). Fix (my own scratch schema, brief allows GRANT on scratch): GRANT USE SCHEMA, SELECT on schema c98_c104w80c1_src to the App service principal; verified with SHOW GRANTS.
No walk432 script exists in app/scripts/live_walk (only walk427, walk434): REQ-432 needs a walk written or a row check inside journey review phase.
Resubmitted journey --phase start as run 234523365696621 on my-aws (results folder /Workspace/Users/amr.ali@databricks.com/c98c104w80c1r1/c104w80c1r1_20261219T065310Z).
REQ-427 BLOCKED not walked yet. REQ-432 BLOCKED not walked yet. REQ-433 PASS-as-superseded. REQ-434 BLOCKED not walked yet.

## c104w80c1r2 continuation (app code unchanged; added scripts/live_walk/walk432.mjs and test/walk432.test.mjs: 62 lines added, 0 removed)
Run 234523365696621 SUCCESS: journey W01-W09 and M01 all PASS at 1440x900 (0 console errors, 0 bad responses); the wizard was skipped on the installed build (Home and Start pages loaded straight, no setup step). Session 1797663327038750784, Discover run 698840633880950 launched at 06:56Z on my-aws and is still RUNNING (task inspire_notebook, 07:00Z), so there are no use cases to walk yet.
Wrote walk432.mjs (REQ-432 row check: verb, amount, Per year on the card, or the Calculate button that opens a dialog) with a dry-run test. The dry-run test needs Playwright from app/frontend (node_modules not installed here); under the serverless node CI hold it is proven on GitHub CI, not run here.
REQ-427 BLOCKED not walked yet (needs the finished Discover run). REQ-432 BLOCKED not walked yet. REQ-433 PASS-as-superseded. REQ-434 BLOCKED not walked yet.

## c104w80c1r3 continuation (app code unchanged: 0 lines added or removed in src and tests)
Discover run 698840633880950 SUCCESS on my-aws. Submitted walk427, walk432, walk434 (each runs 1440x900 and 1280x800) with --session 1797663327038750784 on the scratch App: runs 461361175984976 (427), 605737452654864 (432), 302487944839622 (434) on my-aws; results folders under /Workspace/Users/amr.ali@databricks.com/c98c104w80c1r3/c104w80c1r3_<REQ>_*.
REQ-427 BLOCKED not walked yet. REQ-432 BLOCKED not walked yet. REQ-433 PASS-as-superseded. REQ-434 BLOCKED not walked yet.

## c104w80c1r4 continuation (walker fixes only: 9 lines added, 3 removed in scripts/live_walk, plus test/walk427.test.mjs 9 lines; app code unchanged)
Runs read on my-aws: 605737452654864 (walk432) SUCCESS; 461361175984976 (walk427) and 302487944839622 (walk434) FAILED because the walk went red (rc=1), not infrastructure. Scratch App inspire-c98-c104w80c1 still RUNNING, session 1797663327038750784, build v1.6.2-rc.9.
REQ-432 PASS 1440x900 and 1280x800 (run 605737452654864, 0 console errors, 0 bad responses, shots/REQ-432_desktop.png and REQ-432_laptop.png; value box shows verb, amount and Per year).
REQ-427 root cause (from the 1440x900 screenshot): the Review list row has no asset line by decision REQ-511 (useCaseNoDbus.ui.test.mjs: flags live in the reader); the same screenshot of the opened use case shows "App: No Dashboard: No Lakebase: No Genie Agent: No" in the reader. The walk looked in the list, so it was a walker defect. Fixed walk427.mjs to open the reader first; added test/walk427.test.mjs (dry run; node suites are proven on GitHub CI under the serverless hold). Old runs 461361175984976 (FAIL, walker) retained as evidence.
REQ-434 root cause (screenshot REQ-434-DIALOG_1440): the drawer's value box is already calculated and its button reads "Calculate again", which the walk's button pattern (Calculate value|Edit value|Recalculate) never matched, so no dialog opened. CARD, DRAWER and EXPORT were PASS in run 302487944839622 (xlsx/pptx/pdf caveat). Fixed walk434.mjs to click Calculate again inside the opened drawer.
Resubmitted on my-aws at branch head 57ff3fe74: walk427 run 696503475317067, walk434 run 788118443038762 (folders /Workspace/Users/amr.ali@databricks.com/c98c104w80c1r4/c104w80c1r4_427_20261219T072557Z and c104w80c1r4_434_20261219T072623Z).
REQ-427 BLOCKED walker fixed, rerun submitted. REQ-432 PASS. REQ-433 PASS-as-superseded. REQ-434 BLOCKED walker fixed, rerun submitted.

## c104w80c1r5 continuation
REQ-427 PASS 1440x900 and 1280x800 (run 696503475317067 on my-aws, App inspire-c98-c104w80c1 build v1.6.2-rc.9, [data-use-case-assets] with 4 Yes/No cells in the opened reader, 0 console errors, 0 bad responses, shots/REQ-427_desktop.png and REQ-427_laptop.png).
REQ-434 DIALOG FAIL in run 788118443038762 (walker defect): the Calculate dialog was still on step 1 ("Reading your data to plan the value", Next disabled) and the walker's step loop broke on the disabled Next. Fixed walk434.mjs to wait up to 120s per step for Next to enable (first file: app/scripts/live_walk/walk434.mjs; 8 lines added, 3 removed; no dry-run fixture exists for walk434, app code unchanged). Rerun submitted on my-aws at head 2a161d4ae: run 628532638527672, folder /Workspace/Users/amr.ali@databricks.com/c98c104w80c1r5/c104w80c1r5_20261219T073246Z.
REQ-432 PASS (run 605737452654864). REQ-433 PASS-as-superseded. REQ-434 BLOCKED rerun submitted (CARD, DRAWER, EXPORT PASS earlier).
D-33 pending: App inspire-c98-c104w80c1, schema amr_ali_cat.c98_c104w80c1_src (my-aws), workspace folders c98c104w80c1r1..r5.
WAITING 628532638527672 my-aws read results.json in the folder: 434 DIALOG PASS needs [data-value-disclaimer] in the Calculate dialog at both viewports; record the row, then D-33 cleanup (delete App inspire-c98-c104w80c1 and schema amr_ali_cat.c98_c104w80c1_src)

## c104w80c1r6 continuation (app code unchanged: 0 lines added or removed in src and tests)
Run 628532638527672 (walk434 at head 2a161d4ae) TERMINATED SUCCESS on my-aws; results.json: REQ-434_desktop PASS, REQ-434_laptop PASS (failures [], 0 console errors, 0 page errors, 0 bad responses, 0 failed requests).
REQ-427 PASS 1440x900 and 1280x800 (run 696503475317067).
REQ-432 PASS 1440x900 and 1280x800 (run 605737452654864).
REQ-433 PASS-as-superseded (removed by Amr under REQ-523).
REQ-434 PASS 1440x900 and 1280x800 (run 628532638527672, App inspire-c98-c104w80c1 build v1.6.2-rc.9; CARD, DRAWER, DIALOG, EXPORT shots REQ-434-*_1440.png and _1280.png, REQ-434_desktop.png and REQ-434_laptop.png in the results folder c98c104w80c1r5/c104w80c1r5_20261219T073246Z).
D-33 cleanup done on my-aws: App inspire-c98-c104w80c1 deleted (apps get: does not exist), schema amr_ali_cat.c98_c104w80c1_src dropped (statement SUCCEEDED). No jobs, alerts, dashboards or Genie spaces were created. Workspace result folders c98c104w80c1r1..r5 kept as screenshot evidence (not deleted).
DONE 5b2f36cd3
