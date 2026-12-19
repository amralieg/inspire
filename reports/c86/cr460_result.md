REQ-460 ALREADY-ON-DEV b89ceae12 (agent fix), 30f576fe4 (fail-first tests); origin/dev 6e18ce464
REQ-460 ON-DEV: backend/test/implementUninstallShared.test.js 2 pass 0 fail on dev (tests 2); frontend/test/ui/implementUninstallShared.ui.test.mjs 2 pass 0 fail on dev; backend/test/noCompanyNames.test.js 11 pass 0 fail.
Fail-first proof: the backend test file run against b89ceae12^ (code before the fix) gives 1 pass (must-keep: no agreement uninstalls only the asked use case) and 1 fail (must-fail: agreement uninstalls every sharing use case). The UI test run on the pre-fix tree did not finish in time and was stopped; it is not counted.
Closing grep (app/): uninstall_shared at backend/implementRoutes.js:2184 (server uninstalls sharing use cases only when true) and frontend/src/pages/ImplementPage.jsx:1198 (sent only when sharing use cases exist); the dialog lists them at ImplementPage.jsx:2052.
No code change, so no notebook or frontend rebuild. Live walk: NOT-WALKED (no run submitted; L-gen hold). No Apps, jobs or other assets created (D-33: nothing to delete).
Note: the brief names both scratch/c98_cr460 (already on origin, older) and scratch/c98_cr460dr1 (line 1); pushed to scratch/c98_cr460dr1 to avoid a non-fast-forward.
DONE 6e18ce464
