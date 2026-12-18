REQ-321 ON-DEV: fix 606961a44 (reports/ folder removed from the root tree) is already an ancestor of origin/dev 86ad7a2fa; the other 7 listed failures already passed on dev per the earlier q321 result. Nothing is missing.
REQ-321 PASS (1440x900) NOT-WALKABLE: the row is a backend/frontend test-suite failure list, not UI behaviour; no App created. Evidence on dev 86ad7a2fa: git ls-files | grep -c '^reports' = 0; repoRoot.test.js 4 pass 0 fail; themeContrast + plainErrorRender 13 pass 0 fail.
REQ-321 PASS (1280x800) NOT-WALKABLE: same evidence as above, no viewport-dependent behaviour in this row.
D-33: no App, job, alert, dashboard or Genie space created; nothing to delete.
NOTE: this file lives under reports/ and would fail repoRoot.test.js if merged to dev; do not merge this branch, only read it.
DONE c6384db7b
