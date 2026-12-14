C70-CLS5K2-REGRESS BLOCKED no fix made. On lane/c70_cls (c69_cls5k2 2d28ddd25 + clean merge of origin/dev) implementTableReads (17), d2ScopeClassify (18) and c37bRunCheck (7) all pass locally with deps installed. The D-SL-10B similar-tables UI test (frontend/test/ui/implementTables.ui.test.mjs) and the bulk-action tests (req512BulkActions.ui.test.mjs) need a Playwright Chromium this Arclet lacks and the egress firewall blocks; they must be run on serverless. The lane diff touches only backend (runCheckJobs, scopeClassify, sourceAccess, server.js), no frontend code, so the cause is not identified.
C70-CLS5K-S12-DOMAINS BLOCKED not started (S12/S09 timing not measured, no fail-first test written).
C65-CLS5K BLOCKED not started on this branch; c37bRunCheck passes locally, but no 5,000-table timing proof was produced here.
NOTE app/docs/requirements/ledger.md has no rows for these three ids on origin/dev or the lane branch.
NOTE the first 48 min were lost to a hung node --test: app/node_modules, app/backend/node_modules and app/frontend/node_modules were missing (MODULE_NOT_FOUND). Fixed by npm ci in all three.
NOTE the push was declined by GitHub email privacy; the merge commit was re-authored with the account noreply address (525a9e148).
BLOCKED time budget (3600s) exhausted with no fix; needs the CI failure output for the two regressed tests, or a serverless run, to continue
