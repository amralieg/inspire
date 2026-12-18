# q1197 REQ-1197 (walk004b: REQ-004 Measure editor, REQ-022 MVP scope)
Step 1: origin/dev 5a64e1fb6 already carries the product fixes for both rows (REQ-004: 1e417f4e5 and req004MoneyFieldsVisible.ui.test.mjs; REQ-022: 2b91683c7, 2279474fc, 6288b868d, bdb28e583). REQ-1197 itself is a walk-only row; no product code change.
The Measure editor is a step of the Build MVP wizard (ImplementWizard), so both rows need a finished Discover run first.
Build v1.6.2-rc.9 dry-run release of origin/dev 5a64e1fb6, installer run 236579035168117 on my-aws, scratch App inspire-c98-q1197.
Install SUCCESS (run 236579035168117). App https://inspire-c98-q1197-7474654331476930.aws.databricksapps.com, App SP fc4c7192-838c-4fee-9e76-2989f2dfcecb granted USE CATALOG, USE SCHEMA, SELECT, READ METADATA on fixture catalog amr_ali_cat_02 (tables bank_sales_trading.customer_transactions, bitcoin_transactions, cleaned_weekly_sales, customer_regions).
Discover walk submitted: run 948308092885196, results /Workspace/Users/amr.ali@databricks.com/c98q1197/walks/q1197_20261218T130610Z (journey.mjs --phase start, plan merge).
Recorded for D-33 cleanup: App inspire-c98-q1197 (ledger ~/c98w/q1197/owned_cleanup_ledger.txt); the walk's own submit runs are one-time.
WAITING 948308092885196 my-aws read results.json; take session id from meta; wait for the Discover run to finish; then walk Build MVP: Measure step Closed periods and Statuses boxes (REQ-004) and MVP SQL scope (REQ-022); then delete App via owned_cleanup.py
