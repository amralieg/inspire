# c104w96 result (interim)
REQ-593g-3 BLOCKED-pending-walk: PDF page-top layout is on origin/dev (commits 5646cbf30, 9a5e22f3f, 44e51b781, 6a74fe6bb; agentPdf.js); live walk needs a finished Discover run, fixture schema c98_c104w96_src (4 tables) created in the existing catalog on my-gcp
REQ-594a PENDING-walk: dev has a live formula bar on every wizard step (FormulaBar.jsx mounted in CalculateValueDialog.jsx, REQ-773/776; FormulaFooter.jsx is unmounted dead code, left untouched); no code change made
REQ-594b PENDING-walk: dev reads volume per year from data (valueModel.js totalFormulaOf, groups records_per_year scaled from days of data); no code change made
Code change: 0 lines added, 0 removed (src, tests)
Cleanup (D-33) pending: schema amrali_wwi.c98_c104w96_src, App inspire-c98-c104w96
Continuation r1: prior session (c104w96) had submitted the installer for v1.6.2-rc.8 dry-run on my-gcp: run 248086114704280, App inspire-c98-c104w96 (no active deployment yet); no code change.
WAITING 248086114704280 my-gcp when the installer run SUCCEEDS: confirm schema amrali_wwi.c98_c104w96_src exists (4 tables, else create), confirm wizard skipped and served asset hash, start Discover on that schema and write WAITING <discover run id>; then walk REQ-593g-3 (PDF), REQ-594a, REQ-594b at 1440x900 and 1280x800; D-33 cleanup of App and schema
SETUP-SKIP PASS: installer run 248086114704280 SUCCEEDED on my-gcp (v1.6.2-rc.8 dry-run); App inspire-c98-c104w96 RUNNING, https://inspire-c98-c104w96-8259555029405006.gcp.databricksapps.com; walk run 326625918825740: envSkipsSetupWizard=true, no wizard text, served assets index-BWby2VSo.js and index-BHxzpTyg.css, desktop and laptop 0 console errors, 0 4xx/5xx; schema amrali_wwi.c98_c104w96_src has 4 tables (customers, events, orders, products)
