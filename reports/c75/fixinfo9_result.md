# fixinfo9 result (REQ-574, REQ-620)

Root cause of the branch-caused reds: the infographic branch (scratch/c76_fixinfo8) lagged dev by 30 commits and its earlier dev merges had reverted
dev-owned work in 13 files: REQ-UPG-01 saved-answer seeding (measureSettings.js, ImplementWizard.jsx, CalculateValueDialog.jsx, MvpValuePanel.jsx,
calculatedValue.js, ImplementPage.jsx, ResultsPage.jsx), the C73-INSTALL-SPGRANT CREATE SCHEMA grant (inspire_setup.py), the dark tertiary text colour
(index.css), a showcase route row, and the tests that guard them (test_read_catalogs.py, measureSettings.test.mjs, valueWizardMeasure.ui.test.mjs).
Fix: merged origin/dev, then restored those 13 files from origin/dev; the branch now differs from dev only in the 7 infographic files
(artifactFiles.js, docOptions.js, GenerateDocsDialog/Pages.jsx, ResultsOverview.jsx, c28Dialog + upg05OtherFiles tests). Closing grep:
`git diff origin/dev --stat -- . ':!app/frontend/dist' ':!reports'` lists those 7 files only. dist rebuilt, notebook bundle no diff, cmp ok, noCompanyNames 9/9.

| task | failing test | caused by branch | evidence | fix and test |
|---|---|---|---|---|
| installer_1of1 | test_starter EntryTest.test_the_data_catalogs_are_a_notebook_widget_not_a_constant... "install stopped ... notebook parameter has no value" | NO | baseline run 975016892679721 (sha 82d019cfd) installer_1of1 is also FAILED on both attempts with the same test (787783776587399 log: 1 failed, 353 passed); locally the same AssertionError on origin/dev and on the branch | none, dev red; the branch-caused installer regression was the lost CREATE SCHEMA grant: test_read_catalogs c73 test fails on the old branch, passes now (30/30) |
| frontend_37of64 | reqAud01dDiscoverReview.ui "monitor: one discover row ... exactly once" (0 !== 1) | NO | baseline frontend_37of64 FAILED both attempts on the same test; locally fails identically at 82d019cfd, origin/dev and the branch (8 tests, 7 pass) | none, dev red. REQ-806 w63Scale600 (1846 ms task) shares the shard, load timing |
| frontend_23of64 | implementChooseWords.ui "no MVP yet shows no note" (waitForResponse 15 s on /implement/context) | probably yes, via the ImplementWizard seed regression | baseline green; passes locally on both branch (before) and dev, so CI-only; wizard source was reverted to a different seed effect than dev | ImplementWizard.jsx restored from dev; passes after (16/16 across 3 files). Needs the serverless run to confirm |
| frontend_26of64 | dataFilterDialog.ui "Load groups refused ... Copy is offered" | probably yes, same cause | baseline green; passes locally on branch (before) and dev, so CI-only; the Launch/Results sources carried the reverted savedOf wiring | files restored from dev; passes after. Needs the serverless run to confirm |

Tests restored (not edited): measureSettings.test.mjs, valueWizardMeasure.ui.test.mjs, test_read_catalogs.py. Before/after proof on the old branch src: test_read_catalogs 1 failure -> OK (30), measureSettings 0 pass 1 fail -> 7 pass.
Not confirmed: frontend_23of64 and frontend_26of64 fail only on CI timing; the coordinator's next serverless run is the proof. Not worked: the two dev reds (installer test_starter, monitor review test).
Lines (src, tests): vs dev after the fix, +25/-11 src and +25/-0 tests (7 infographic files only); vs the old branch head, 13 files restored.
DONE 93cc43692
