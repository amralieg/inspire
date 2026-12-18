REQ-619 on dev 22e2b692a: the fixes are already on dev (25 commits, e.g. 88d22c5bc slim use-case SELECT, 6296ac6b4 and 06f23f410 memoized chunked light rows); nothing missing in code, so no code change. Earlier result: q619 (scratch/c98_q619) NOT-WALKABLE live, DONE bcadfff59.
REQ-619 backend PASS dev 22e2b692a backend/test/c25Scale600.test.js 3/3 (select list, answer under 10 MB for 600 rows, steps route 200)
REQ-619 1440x900 PASS (local harness, NOT an installed App) dev 22e2b692a, frontend/test/ui/c25Scale600.ui.test.mjs 1/1 pass; clicked Show all 600, last row 'Scale case 600' attached in 965 ms, 600 rows, 0 console errors, 0 4xx/5xx; screenshot reports/c86/q619n/REQ-619_1440x900.png
REQ-619 1280x800 PASS (local harness, NOT an installed App) dev 22e2b692a, same clicks, 863 ms, 600 rows, 0 console errors, 0 4xx/5xx; screenshot reports/c86/q619n/REQ-619_1280x800.png
REQ-619 live-App walk NOT DONE: no step seeds a 600 use case run into an installed scratch App (a real 600 use case discovery is not a 30 min step), so served-asset-hash check does not apply; evidence is the tests plus harness screenshots above. Ledger row stays OPEN for Amr's own screenshots of the field report; this result does not close that.
Nothing created on any workspace (no App, job, alert, dashboard or Genie space), D-33 has nothing to delete.
DONE 99fa0af24
