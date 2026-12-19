REQ-180 FIXED scratch/c98_m180r2 69c69d4eb4723c0cb9d203b868ad7fef73f50a17 Items (1),(2),(4),(3) were already on origin/dev (acc438125, 1e1a9002f, 8e6c7589c); the one remaining site, the describe-focus (Data Filters) readColumns/readValues, was fixed in m180 (70cc39aca) but never reached dev, so it is cherry-picked here. Fail-first: implementPickedTableMissing.test.js before the fix: 500 !== 400 with information_schema.columns named; after: 10 pass with dataFocus.test.js. Closing grep: both reads in backend/implementRoutes.js:1246-1247 go through I.readPickedTable.
CHECK noCompanyNames.test.js 11/11; notebook copies cmp-identical; bundle-agent-notebook leaves no diff; no frontend change so no UI build
CHECK node suites: no serverless run submitted (CI hold D-G13-14); no GitHub CI run cited yet
REQ-180 NOT-WALKABLE needs a use case whose catalog is gone, produced only by a full discovery run; the route test on the branch is the proof
CREATED none (no App, job, alert, dashboard or Genie space; D-33 n/a)
DONE 69c69d4eb4723c0cb9d203b868ad7fef73f50a17
