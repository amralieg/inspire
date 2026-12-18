# c104w45 result (REQ-789, REQ-790, REQ-784)

Code status on origin/dev (checked in code, no change needed to src):
- REQ-789: on dev. Run wizard first step has "Currency for all value figures" (app/frontend/src/pages/LaunchPage.jsx, CurrencySelect id run-currency); run currency recorded server-side (commits df8f64606, 33020ef68, 06940ca21).
- REQ-790: on dev. Value wizard shows the run currency as a label only (app/frontend/src/components/ValueEditPanel.jsx data-run-currency); no currency select there (commits 4317ffda5, 80c33c1fb).
- REQ-784: on dev. Bulk "Calculate value for N" (app/frontend/src/components/ValueBulkBar.jsx, BulkCalculateDialog.jsx; commits 163b5b5f6, 5aee5516a).
Lines added/removed: src 0/0, tests 0/0; one new walk script scripts/live_walk/walkc104w45.mjs (+60/-0).

Build: dry-run v1.6.2-rc.9-dry from origin/dev 01c6a9641, installed on scratch App inspire-c98-c104w45 on my-gcp (catalog amrali_wwi), installer run 368258730828388 SUCCESS (first run 489331606786592 failed only because App compute was still STARTING; rerun after ACTIVE).
App URL: https://inspire-c98-c104w45-8259555029405006.gcp.databricksapps.com

REQ-789 WAITING walk run 683482201025792 (served asset hash, setup wizard skipped, 1440x900 and 1280x800 shots in the run folder)
REQ-790 WAITING walk run 683482201025792 (BLOCKED if the App has no finished run to open; then needs a run)
REQ-784 WAITING walk run 683482201025792 (same condition)

D-33 cleanup pending: App inspire-c98-c104w45, workspace folder inspire-install-c98-c104w45, installer and walk jobs/runs; delete after the walk results are read.

WAITING 683482201025792 my-gcp read results in /Workspace/Users/amr.ali@databricks.com/inspire-install-c98-c104w45/c104w45_20261218T215327Z (results.json, shots/), record PASS/FAIL/BLOCKED per REQ row, then D-33 cleanup and DONE
