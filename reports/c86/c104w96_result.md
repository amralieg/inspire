# c104w96 result (interim)
REQ-593g-3 BLOCKED-pending-walk: PDF page-top layout is on origin/dev (commits 5646cbf30, 9a5e22f3f, 44e51b781, 6a74fe6bb; agentPdf.js); live walk needs a finished Discover run, fixture schema c98_c104w96_src (4 tables) created in the existing catalog on my-gcp
REQ-594a PENDING-walk: dev has a live formula bar on every wizard step (FormulaBar.jsx mounted in CalculateValueDialog.jsx, REQ-773/776; FormulaFooter.jsx is unmounted dead code, left untouched); no code change made
REQ-594b PENDING-walk: dev reads volume per year from data (valueModel.js totalFormulaOf, groups records_per_year scaled from days of data); no code change made
Code change: 0 lines added, 0 removed (src, tests)
Cleanup (D-33) pending: schema amrali_wwi.c98_c104w96_src, App inspire-c98-c104w96
WAITING build-and-install my-gcp build v1.6.2-rc.8 dry-run then install on inspire-c98-c104w96, then start Discover on c98_c104w96_src
