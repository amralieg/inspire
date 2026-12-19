# devp03 result (REQ-1454 harvest, tests at e32c4d162 on my-gcp serverless)
Runs submitted (sha e32c4d1626f17b43967e56161967f394d1533fca):
- py 38443617833126: rc14_key_measure (REQ-118), c52_i43_untested_bugs (REQ-133), rc2_zero_money (REQ-141), rc2_app_without_genie + v157_genie_repoint (REQ-152)
- backend 323041744572624: rowGroups, rc13DataFilters (REQ-125), implementWizardApp (REQ-152)
- frontend 629469609571636: c24PaneSplit, launchTableScope, req612Label (REQ-125), measureRule (REQ-141)
- shell 62497011564213: appWithoutGenie, genieGate (REQ-152)

# devp03r1 continuation (branch scratch/c98_devp03r1, tests at e32c4d1626f17b43967e56161967f394d1533fca)
Infra finding: my-gcp serverless node suites failed in the environment, not the product: backend "OSError: [Errno 8] Exec format error: 'node'" (run 323041744572624 task 536630373058325) then "Cannot find module 'express'" (task 948556179090391, rowGroups.test.js, 23 pass / 1 fail because npm was missing); shell and frontend "FileNotFoundError: npm" (runs 62497011564213, 629469609571636). Resubmitted once on my-adp per the brief.
REQ-118 PASS run 38443617833126 my-gcp py suite 32 passed, 0 failed (rc14_key_measure included)
REQ-133 PASS run 38443617833126 my-gcp py suite 32 passed, 0 failed (c52_i43_untested_bugs included)
REQ-125 PENDING backend 347984152454416 + frontend 686095502592367 on my-adp (rowGroups, rc13DataFilters, c24PaneSplit, launchTableScope, req612Label); TESTS-PASS expected, walk at final build
REQ-141 PENDING py part passed (rc2_zero_money, run 38443617833126); frontend measureRule in 686095502592367 on my-adp; walk at final build
REQ-152 PENDING py part passed (rc2_app_without_genie, v157_genie_repoint, run 38443617833126); backend implementWizardApp 347984152454416 and shell appWithoutGenie/genieGate 1101180755487267 on my-adp; walk at final build
D-33: no App, job, schema or folder created by this session besides CI run snapshots.
WAITING 347984152454416,686095502592367,1101180755487267 my-adp read the three run results, write PASS or TESTS-PASS for REQ-125/141/152 (walk at final build), push, then DONE
