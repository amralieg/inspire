# rv4 REQ-1461 ledger reconciliation (branch scratch/c98_rv4 from origin/dev 846a57c69)
Tests prove code on dev, not live behaviour; no walks run. Test counts are per command (up to 3 files), shared where noted. No code changed, so no fail-first test added.
REQ-085 ON-DEV c1f067f2c e8aaef0c5 backend/test/c47pin_req085.test.js 5/5 (run with documentActions, c47I44Untested)
REQ-086 ON-DEV c1f067f2c app_shell/web/test/c47pin_req086.test.mjs 8/8 (with genieFirstLoad, saveHints)
REQ-089 ON-DEV 79968c4e8 1e417f4e5 16e0d165e frontend/test/c47I43Untested.test.mjs 4/4 (with c47Req101Report, c43BuildFailOptions); ui variant 72/72 pass (with d1Req587Shell, implement.ui minus its timeout)
REQ-091 ON-DEV 46f1a5f72 frontend/test/ui/c47pin_REQ-091.test.mjs 41/41 (with buildNext, start)
REQ-092 ON-DEV ca7d8ccfd 9e191b115 a55f59a8e c1954085e app_shell/web/test/genieFirstLoad.test.mjs 8/8 (shared run); ledger says OPEN: stale
REQ-095 ON-DEV d9c02c675 e73a027b0 7a5d62abd ca7d8ccfd frontend/test/ui/start.ui.test.mjs 41/41 (shared run); ledger says OPEN: stale
REQ-096 ON-DEV ca7d8ccfd d4ad9db40 a26956c88 9c9dc5967 backend/test/valueRunKinds.test.js + start.ui.test.mjs 10/10 and 41/41; ledger says OPEN: stale
REQ-097 ON-DEV 10c0231af ba5883d46 16e0d165e backend/test/documentActions.test.js 5/5 (shared run); feature removed by design (REQ-503 FX-116), test asserts no source asks for the action
REQ-099 ON-DEV ca7d8ccfd 87b49125b app_shell/web/test/saveHints.test.mjs 8/8 (shared run)
REQ-100 ON-DEV 1e417f4e5 c806de3af frontend/test/ui/implement.ui.test.mjs -t REQ-100 1/1 (full file hit my 300s cap with 0 fails reported, not completed; py rc13_data_filters_test.py not run: pytest not installable, PEP 668)
REQ-101 ON-DEV ca7d8ccfd dc9b73c53 e7a193ac6 4597b14d9 frontend/test/c47Req101Report.test.mjs + c43BuildFailOptions.test.mjs 4/4 (shared run); covers the build-failure options only, not a live self-heal; ledger says OPEN: stale for code, live proof still pending
REQ-102 ON-DEV 7cbad5fdb d4f0d30fe 10c0231af 04d6c903b backend/test/c47I44Untested.test.js 5/5 (shared run)
REQ-103 ON-DEV 7241cd66d dc300b2b8 1edd6188e b255d8cbd backend/test/currencyRatesNoColumn.test.js + valueRunKinds.test.js 10/10 (first run failed on missing react until frontend npm ci; py rc14_fx tests not run, no pytest)
REQ-104 ON-DEV 1d7a75135 f563ab934 46f1a5f72 frontend/test/ui/buildNext.ui.test.mjs 41/41 (shared run)
REQ-105 ON-DEV (no commit names the id; covered by buildNext.ui.test.mjs 41/41, ledger LIVE-PASS b7dca52b9)
REQ-109 ON-DEV 10c0231af dc7e48dff 46fb0faa4 6bccea573 frontend/test/ui/d1Req587Shell.ui.test.mjs 72/72 (with c47I43Untested.ui, implement.ui timed out)
REQ-110 ON-DEV cb33a5f5b 5f23bccda f5b5f5609 16e0d165e app_shell/web/test/phoneHeader.test.mjs 1/1 (header only; hub/sections/groupingNav tests not run)
REQ-111 ON-DEV cb33a5f5b 5f23bccda f5b5f5609 16e0d165e app_shell/web/test/phoneHeader.test.mjs 1/1
REQ-115 ON-DEV eaef3bf75 backend/test/releaseLabel.test.js 3/3 (checks the release label; "each installer installs its own files" is not shown by it, live installer proof not run); ledger says OPEN: partly stale
Ledger text not edited: 19 of 19 rows have code on dev; ledger Status column needs updating by the coordinator. OPEN rows fixed: none needed. Created assets (Apps, jobs, etc.): none.
DONE 1def9381f
