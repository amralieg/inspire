# q1170m result (REQ-1170, REQ-803)
REQ-803 FAIL-ON-BRANCH-BEFORE-FIX, PASS-AFTER: req803Scale "20 domain runs" counted 201 workspace calls in one launch (limit 160): nativePolicied (REQ-418) added one GET unity-catalog/tables/<t> per table (50 per launch). Fix: read row_filter/column mask from the schema listing already kept on req.tableListings; per-table GET only when the schema was not listed. Commit db2fa583b332fd24cd31b41ea565fc8f32a99381. Dependencies installed first (backend and frontend npm ci); the first run without them failed everywhere on missing modules.
REQ-1170 PASS: spIdentity.test.js (incl. new test, fails before / passes after) and req803Scale.test.js green; closing grep: only sourceAccess.js nativePolicied read tables/<t> per table.
FULL backend suite after fix: pass 4769, fail 7: 4 baseline (must-exclude table, 2 goldens, REQ-418 strategy file) plus 3 not from this change: root-tree tests x2 (reports/ exists at root on this branch, absent on dev; reports must stay off dev at merge) and installer python tests (pytest not installed on this Arclet).
Not run: live walk (backend-only change; proof is the serverless CI run, coordinator).
Created assets: none.
DONE db2fa583b332fd24cd31b41ea565fc8f32a99381
