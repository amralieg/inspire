fix1234b OK 704f54a49 tests: noCompanyNames 9/9, req1234WizardReload.ui 2/2; cmp, ast.parse, size 5896057, embed check, bundle clean
fixruncheck2 OK 397826bbb tests: c37bRunCheck + d2ScopeClassify 28/28, noCompanyNames 9/9; regen commit is empty (generated files already current); the result-report commits were not applied
fix189genie OK 094f429b6 tests: rc2_fix_cards_projection + w68_req237_failed_page_id 9/9 (pytest), noCompanyNames 9/9; conflicts only in generated files, resolved by regen; inspire_lib.py source kept both sides
fixdemoreplay OK d97a0f627 tests: showcaseBundles.ui 50/50, noCompanyNames 9/9 (run before the final regen commit); cmp, ast.parse, size 5896755, embed check passed; cherry-picked report file removed
Each step's regen head is a fast-forward point on scratch/c84_merge4green. Dropped as report-only or pre-merge: 9909b7004, e07b5d018, dec190225, 5a176ac2b, 31b6fa11e and all pre-merge, drop-reports and full-regen commits.
DONE d97a0f627
