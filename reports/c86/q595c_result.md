# q595c result
Row: REQ-595c (Failed-build card: one clear set of choices, one Report action).
Already on origin/dev: 725e2e8cf and merge f4e4dcde3 (one Report issue dialog, stopped build offers one choice), tests d1381ac55 (implementWizard stopped choices are the notebook only). origin/dev at f039e503e.
Closing grep: "Copy diagnostics" has 0 hits in app/frontend/src and app/backend/lib; the only Report action is "Report issue" (useBuildDiagnostics.jsx:32).
Tests on origin/dev, local: backend/test/buildDiagnostics.test.js 12/12 pass; implementWizard.test.js -t stopped 4/4 pass (the file's other tests need the frontend build and were not run beyond that filter).
Live walk: no scratch App installed. The failed-build card only appears after a real build failure, which a walk cannot trigger on demand, so the passing tests are the proof.
Created assets (D-33): none.
REQ-595c NOT-WALKABLE f039e503e already fixed on dev by f4e4dcde3/d1381ac55; tests pass; failed-build card needs a real failing build
DONE 9e262becc
