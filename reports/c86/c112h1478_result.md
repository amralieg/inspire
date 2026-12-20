REQ-1478 ON-DEV: 9fed84970 test app/backend/test/inspireJobParams.test.js::"a run with no business name is refused before any job starts, and a typed name wins (REQ-1478)" pass (26/26 in file on current dev 84d185847)
Closing grep: the only site that starts the agent notebook job is server.js:1090 -> sanitizeInspireNotebookJobParams (refuses blank/whitespace/null/missing with 400, keeps a trimmed typed name). Other run-now sites: implementRoutes.js:3940 (implement rerun of a stored job, overrides only) and demoDataPipeline.js:324 (demo-data notebook, different notebook, no business-name widget).
Guard: the existing test has the must-fail cases ({}, '', '   ', null) and the must-keep case ('  Retail  ' -> 'Retail').
Live walk: none needed beyond the ledger's 3 h failure-class sweep of the test workspace, which the coordinator runs after the merge.
Lines added/removed: src 0/0, tests 0/0 (no code change; result file only).
DONE PLACEHOLDER
