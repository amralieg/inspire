# cr1039 (REQ-1039, C74-FIX616-CATALOG-LITERAL)

REQ-1039 ALREADY-ON-DEV 09521eba2 (REQ-1007) app/backend/test/noCompanyNames.test.js: 11 pass, 0 fail on origin/dev febd13410; same file with walk616_own.mjs restored from 09521eba2^ (before the fix): 10 pass, 1 fail ("no REQ-616 walk script hard-codes a catalog, schema or workspace name"), so the test is red before the fix and green after.
REQ-1039 ON-DEV: walk616_own.mjs reads the catalog from --catalog or WALK_CATALOG and exits 2 without it; the guard scans app/scripts/live_walk/walk616*.mjs for dotted names, "name: '<x>', exact" and sample/hive/workspace-id literals (planted-literal case and must-keep args case both pass). Also covered by app/agent/tests/unit/reports_catalog_literal_test.py (REQ-1042) for reports/.
RISK (kept open at High per Amr's instruction): branch scratch/c73_fix616 (a249a885b on remote, KEPT, not deleted) predates the fix, so its walk616_own.mjs still hard-codes a catalog literal in the picker step. Merging or reusing that branch would commit a workspace-specific catalog name into the repo and tie the walk to one workspace. Mitigation: never merge c73_fix616; walk scripts come from dev.
APP none (no code change needed).
NOT-WALKED: no live proof needed (test-level guard).
Created assets: none.
DONE d4d6fc3b0
