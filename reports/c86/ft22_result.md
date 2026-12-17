# ft22 result (branch scratch/c98_ft22 from origin/dev e098fb28f0); no code change needed
REQ-103 ON-DEV: fx rates + saved averages 1edd6188ec/dc300b2b8f; no-currency-column rates fix 1b6927a5a; tests backend/test/currencyRatesNoColumn.test.js + fxRates.test.js 15/15 pass, rc14_fx_release_test.py pass; live walk still pending (later walk builder)
REQ-104 ON-DEV: Build Now/Build custom 16e0d165e9, free-name 1d7a75135c; frontend/test/ui/buildNext.ui.test.mjs + c47pin_REQ-104.test.mjs, with measureRule.ui.test.mjs 27/27 pass; live walk pending
REQ-115 ON-DEV: installer refuses other release f75e7f1fa9, test eaef3bf754; app/installer/test/test_starter.py 49 tests OK (2 skipped), req115 test passes
REQ-120 ON-DEV: Genie rounds capped at shared 40 min budget 89e37268f8, timeout test e91cbacd03, round minutes logged 6bccea5737; tests/unit/rc14_genie_round_timing_test.py pass (3 tests; 13 passed with the other two python files); note the 110-min cause was only evidenced by Genie stage timing, a slow real build is not re-measured here
REQ-141 ON-DEV: currency radios aligned, details panel fills right (measureRule.ui.test.mjs 'REQ-141' case, 1280x800 pass), zero-money defaults rc2_zero_money_test.py pass; live walk pending
No App, job, alert, dashboard or Genie space was created. Not run: noCompanyNames, notebook cmp (no agent file changed).
DONE e098fb28f0
