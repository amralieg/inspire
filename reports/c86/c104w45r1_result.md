# c104w45r1 result (REQ-789, REQ-790, REQ-784; continues c104w45)

Code status on origin/dev (checked in code, no change needed to src):
- REQ-789: on dev. Run wizard first step has "Currency for all value figures" (app/frontend/src/pages/LaunchPage.jsx, CurrencySelect id run-currency); run currency recorded server-side (commits df8f64606, 33020ef68, 06940ca21).
- REQ-790: on dev. Value wizard shows the run currency as a label only (app/frontend/src/components/ValueEditPanel.jsx data-run-currency); no currency select there (commits 4317ffda5, 80c33c1fb).
- REQ-784: on dev. Bulk "Calculate value for N" (app/frontend/src/components/ValueBulkBar.jsx, BulkCalculateDialog.jsx; commits 163b5b5f6, 5aee5516a).
Lines added/removed: src 0/0, tests 0/0; one new walk script scripts/live_walk/walkc104w45.mjs (+60/-0).

Build: dry-run v1.6.2-rc.9-dry from origin/dev 01c6a9641, installed on scratch App inspire-c98-c104w45 on my-gcp (catalog amrali_wwi), installer run 368258730828388 SUCCESS (first run 489331606786592 failed only because App compute was still STARTING; rerun after ACTIVE).
App URL: https://inspire-c98-c104w45-8259555029405006.gcp.databricksapps.com


D-33 cleanup pending: App inspire-c98-c104w45, workspace folder inspire-install-c98-c104w45, installer and walk jobs/runs; delete after the walk results are read.



Walk run 683482201025792 (my-gcp, SUCCESS) read: results.json, walk.log, served_assets, 6 shots (REQ-<n>_desktop = 1440x900, _laptop = 1280x800). Build v1.6.2-rc.9-dry from 01c6a9641; served assets index-BWby2VSo.js, index-BHxzpTyg.css, ImplementWizard-DhFHSPka.css; setup wizard skipped (envSkipsSetupWizard=true); 0 console errors, 0 page errors, 0 4xx/5xx on every row.

REQ-789 PASS 1440x900 and 1280x800: Get Started > Start New Discovery shows "Currency for all value figures" (#run-currency); USD -> EUR changed and stuck; App https://inspire-c98-c104w45-8259555029405006.gcp.databricksapps.com (since deleted), run 683482201025792, code on dev (df8f64606, 33020ef68, 06940ca21)
REQ-790 BLOCKED value wizard needs a finished run; the App has none (walk: "no finished run on this App to open the value wizard"). A run needs a discovery job over source tables; amrali_wwi has no source tables and the brief bars GRANTs and fixture schemas. Code on dev (ValueEditPanel.jsx data-run-currency label, no select; 4317ffda5, 80c33c1fb) but not proven live. Next: walk on an App with a finished run.
REQ-784 BLOCKED same cause: Results has no finished run, so the bulk "Calculate value for N" button was not exercised live. Code on dev (ValueBulkBar.jsx, BulkCalculateDialog.jsx; 163b5b5f6, 5aee5516a). Next: same walk on an App with a finished run.

Lines added/removed: src 0/0, tests 0/0 (walk script scripts/live_walk/walkc104w45.mjs +60/-0 from c104w45).

D-33 cleanup on my-gcp: deleted App inspire-c98-c104w45 (state DELETING), jobs 977426481399081 (walk), 951658349435946 and 152162280508745 (installer proofs), workspace folders inspire-install-c98-c104w45 and /Workspace/Shared/inspire-ai/apps/inspire-c98-c104w45. No refused deletes. Left alone: other builders' jobs on the same workspace.
BLOCKED no finished run on any scratch App for REQ-790 and REQ-784 (needs a discovery run over source tables; brief bars grants and fixtures); REQ-789 PASS
