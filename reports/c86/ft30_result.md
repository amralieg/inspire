REQ-433 NOT-CODE (superseded: Amr's REQ-523 removed the score-refine banner and routes; proof backend/test/req523_noScoreRefine.test.js, 7 pass with the two disclaimer tests; original build d161f6834, removal on dev e098fb28f) — no change
REQ-434 ON-DEV (disclaimer on routes, constant shared: 7dd62d91c; backend/test/valueDisclaimer.test.js + openapiValueDisclaimer.test.js; ui/valueDisclaimer.ui.test.mjs 17 pass in run with valueCalcNow and valueEdit) on e098fb28f
REQ-435 ON-DEV (editable value box and non-data drivers: 3136429b3, 00ac76551; valueEdit.ui.test.mjs, c49ReopenSavedPlan.ui.test.mjs 2 pass, backend valueDriversCalc/valueDriversRoutes/valueAnswersRoutes 20 pass, valueDrivers.test.mjs) on e098fb28f
REQ-441 ON-DEV (bulk value run, 4 workers, progress, retry: e7219e651, 510aadcf9; frontend/test/valueBulk.test.mjs + valueDrivers.test.mjs 16 pass; ui/w68bValueRetry.ui.test.mjs pass) on e098fb28f
REQ-442 ON-DEV (Calculate now on every step before Save: d1051e322, 16c4fa830, e60bb8d69; ui/valueCalcNow.ui.test.mjs pass within the 17) on e098fb28f
Note: no code changed, so notebooks and bundle are untouched (cmp identical, bundle leaves no diff). Live walk is for a later walk builder; ledger rows stay OPEN until that walk. No App, job, alert, dashboard or Genie space created.
DONE e098fb28f
