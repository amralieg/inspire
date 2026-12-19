REQ-321 REGRESSED-AND-FIXED: 606961a44 had removed reports/ from dev, but the mtr148 merge train re-landed five result files (reports/c86/g1469d, g1481, g1484, g1485, mtr148), so repoRoot.test.js "committed root tree holds only the allowed root entries" was red on origin/dev 6e18ce464 (actual root had 'reports').
APP a272a7828: git rm of the five files; closing grep git ls-files | grep -c '^reports' = 0 on the app commit. repoRoot + themeContrast + noCompanyNames: 25 pass 0 fail (was 24 pass 1 fail with the reports folder). cmp of the two agent notebooks identical, bundle leaves no diff; agent and UI untouched so no regeneration or build.
REQ-321 NOT-WALKED: a test-suite failure row, no UI behaviour; no App, job, alert, dashboard or Genie space created (D-33: nothing to delete).
NOTE: this file lives under reports/ and fails repoRoot.test.js if merged; merge only a272a7828 (the app commit), not this docs commit.
DONE 212c9428f
