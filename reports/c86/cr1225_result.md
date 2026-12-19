REQ-1225 ALREADY-ON-DEV 43b998d47 (origin/dev tip; ValueMap.jsx last changed by 2819149d4/24d4969e0, REQ-1123): app/frontend/test/ui/c22Ui6.ui.test.mjs (results#15) + w65A11y.ui.test.mjs + w65bA11y.ui.test.mjs (W65 value map): 19 tests, 19 pass, 0 fail, run from app/frontend after npm ci. The fix812m commit cbf3f0faf that broke them is not an ancestor of dev (object absent from the mirror), so dev never carried the break; no code change needed. Existing tests already cover both behaviours, so no new test added.
APP none (no code commit)
app/backend/test/noCompanyNames.test.js: 11 pass, 0 fail.
Not walked: no UI change. No Apps, jobs, alerts, dashboards or Genie spaces created. No serverless run submitted.
DONE d5d872a4d
