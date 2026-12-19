# yreq595c result
Row: REQ-595c (Failed-build card: one clear set of choices, one Report action). Continues q595c (ended DONE 9e262becc).
Step 1: origin/dev (327664c63) already satisfies the row via 725e2e8cf, merge f4e4dcde3 and tests d1381ac55. No code change on this branch.
Closing grep: "Copy diagnostics" has 0 hits in app/frontend/src and app/backend/lib; the only Report action is "Report issue" (useBuildDiagnostics.jsx:32).
Tests on origin/dev 327664c63, local node v24.22.1: backend/test/buildDiagnostics.test.js 12/12 pass; implementWizard.test.js --test-name-pattern=stopped 4/4 pass.
Live walk: the failed-build card only appears after a real build failure, which a walk cannot trigger on demand, so the passing tests are the proof.
Created assets (D-33): none (no App, job, alert, dashboard or Genie space). Lines added/removed: src 0/0, tests 0/0.
REQ-595c NOT-WALKABLE 327664c63 already fixed on dev by f4e4dcde3/d1381ac55; tests re-run pass; failed-build card needs a real failing build
DONE 9519e7448
