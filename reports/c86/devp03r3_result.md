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

# devp03r2 continuation (branch scratch/c98_devp03r2, tests at ce350e304de028182fe1f268d42e3d2ef59eb1ca)
Root cause of the three my-adp failures (runs 347984152454416, 686095502592367, 1101180755487267): infrastructure, not product. Backend: "OSError: [Errno 8] Exec format error: 'node'"; frontend and shell: "FileNotFoundError: [Errno 2] No such file or directory: 'npm'". Same class as the my-gcp failures: the serverless image has no usable node/npm. Resubmitted once on my-uae per the brief (same SHA, same files).
REQ-125 PENDING backend 147462873935277 + frontend 902683749213434 on my-uae; TESTS-PASS expected, walk at final build
REQ-141 PENDING frontend measureRule in 902683749213434 on my-uae; py part passed (run 38443617833126); walk at final build
REQ-152 PENDING backend implementWizardApp 147462873935277 and shell appWithoutGenie/genieGate 987904919650523 on my-uae; py part passed; walk at final build
If my-uae also fails with a missing or non-executable node/npm: record FAIL(infra) with the error line; the first file to look at is app/scripts/serverless_ci_runner.py (node check at the use-case fallback, line ~147: it only tests shutil.which, not that node runs).
D-33: no App, job, schema or folder created by this session besides CI run snapshots.

# devp03r3 continuation (branch scratch/c98_devp03r3, same SHA ce350e304de028182fe1f268d42e3d2ef59eb1ca)
Root cause of the three my-uae failures (runs 147462873935277, 902683749213434, 987904919650523; two failed ci tasks each): RuntimeError "no test files selected" (serverless_ci_runner.py line 152). Params were correct (suite backend, shell or frontend, files e.g. rowGroups,rc13DataFilters,implementWizardApp). The image has no usable node, so main() falls back to the py shard at line 147, and the node-suite file names match no py files. Same infrastructure class as the my-gcp and my-adp failures: node/npm missing on serverless. This is open issue REQ-1471 (High), owned by other lanes (scratch/c98_q1471g6r1, c98_c104fx08r7); not fixed here to avoid a duplicate change. Already resubmitted on my-adp then my-uae, so no third submit (and none on my-gcp per Governor 17).
REQ-118 PASS run 38443617833126 my-gcp py suite 32 passed, 0 failed
REQ-133 PASS run 38443617833126 my-gcp py suite 32 passed, 0 failed
REQ-125 FAIL(infra) backend 147462873935277 + frontend 902683749213434 my-uae: no test files selected, node missing on serverless (REQ-1471); rerun after REQ-1471 lands on dev; walk at final build
REQ-141 PARTIAL py part PASS (run 38443617833126); frontend measureRule FAIL(infra) in 902683749213434 (REQ-1471); walk at final build
REQ-152 PARTIAL py part PASS (run 38443617833126); backend implementWizardApp 147462873935277 and shell 987904919650523 FAIL(infra) (REQ-1471); walk at final build
First file for the fix: app/scripts/serverless_ci_runner.py (node fallback at line 147 should fail with "node missing", not select py files).
D-33: no App, job, schema or folder created by this session.
DONE 85cf6e4b5d41e8f44f0b6fc89e6df41189603f9d
