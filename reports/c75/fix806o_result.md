C70-DOCSINFO-REQ806 WIP code fc8e13970 (on top of fix806 c0bbf9b08, which descends from dev): root cause of the 16-19 s rows: one Review page sends 15+ warehouse reads at once (values, figures, history, runs list, 9.8 MB use cases) and the results read queued behind them (16.5 s wait for a ~2 s read); plus the session check ran before the results read (two warehouse answers in a row) and the read started only after the lazy Review page code loaded (~1.25 s after navigation)
FIX 1 first-paint SQL lane: a person's reads run at most 6 at a time (lib/sqlStatements.js PERSON_SQL_SLOTS, runWithSqlLane in requireToken); /api/inspire/results runs in runFirstPaint and never waits for a slot; test sqlStatements.test.js (fails before: no lane)
FIX 2 session check beside the results read, answer withheld until the check passes (server.js sendResults); test resultsRoutes.test.js: 617 ms before, 318 ms after for 300 ms reads (bar 500)
FIX 3 payload: API JSON of 8 KB or more goes out gzip'd (lib/jsonGzip.js, app.use('/api')); test resultsRoutes.test.js: 600 use case results at most a quarter of plain JSON on the wire (fails before: no gzip)
FIX 4 a Review opened by #/review/<run> starts its results and use case reads at boot (frontend/src/lib/firstRead.js, App.jsx, ResultsPage.jsx readOnce); test frontend/test/firstRead.test.mjs
D-1 no App-side results cache: results_json is reread after document generation (refreshResultsJsonForSession) and the existing route tests read session 42 fresh on each call; a cache would serve stale results
Local: resultsRoutes 11/11, sqlStatements 31/31, sec02_at2 pass, firstRead 1/1, noCompanyNames 9/9, notebook cmp equal, bundle no diff, frontend build ok; w63Scale600.ui.test.mjs not rerun locally
R01-desktop PASS 1440x900 cold open of the first 600 use case run 2692 ms (bar 3000); build fc8e13970 installed through the workspace installer (installer run 964657954475540, served index-4_qZGwev.js = build, setup wizard skipped) on scratch App inspire-c75-fix806 (my-aws); walk run 719776657474903; clicks: none, hash route #/review/<run>; no console error, no 4xx/5xx; shot R01_desktop.png in the walk folder
R01-laptop NOT WALKED
R02-desktop NOT WALKED
R02-laptop NOT WALKED
LEFT: install fc8e13970 on inspire-c75-fix806 (my-aws) through the workspace installer (an install recipe was being prepared in ~/c64/fix806o/install, not persisted), confirm no job of its SP runs, walk app/scripts/live_walk/walk806.mjs on both viewports and both rows, report ms per row against 3000; CI on serverless by the coordinator
WIP fc8e13970
