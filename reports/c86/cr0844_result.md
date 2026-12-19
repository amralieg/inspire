# cr0844 result (REQ-0844)

REQ-0844 ALREADY-ON-DEV 98d95cac5 (merged via fb6fad74e, on origin/dev febd13410) app/backend/test/launchStalled.test.js: 7 pass, 0 fail on dev; the covering test "expanding a schema on a cold warehouse answers within one budget and cancels the SHOW SCHEMAS it stopped waiting for" is red on 98d95cac5^ server.js (pass 0, fail 1) and green on dev.
Closing grep: the only callers of listSchemasSql and listCatalogNamesSql are server.js:1940 and :2018, both via answeredOrCancelled, which aborts the statement when the budget ends.
Pre-push checks on dev: noCompanyNames 11 pass 0 fail; agent notebook copies cmp-identical; bundle-agent-notebook leaves no diff. No agent or UI change, so no notebook regeneration or frontend build.
NOT run: no live walk (the row needs none; hard stops L-gen and L-fix apply). No Apps, jobs, alerts, dashboards or Genie spaces created.
APP none (no code change needed; dev tip febd13410)
DONE febd13410
