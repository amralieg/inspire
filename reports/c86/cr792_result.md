REQ-792 ON-DEV: ALREADY-ON-DEV df8f64606 (also 4317ffda5, 80c33c1fb, 296e4980c, 33721a5bd) on origin/dev febd13410. Step 1 of the Start wizard is business name, then currency (USD default), then the optional profile picker with no warning icon; step 2 is the path buttons ("what would you like to do").
Tests (run locally on origin/dev febd13410, no code change): app/frontend/test/ui/c36RunCurrency.ui.test.mjs 5/5 pass (REQ-789 1 asserts the step order and the path buttons on step 2; REQ-790 2 asserts the picker is optional with no danger icon); app/frontend/test/currencySelect.test.mjs 7/7 pass. Both name REQ-792; a fail-first test already exists, so none added.
Live walk: NOT-WALKED (dev already carries the live walk spec walkWizardFirst.mjs and the c104w44 screenshots; no code change here).
Apps, jobs, alerts, dashboards, Genie spaces created: none.
DONE febd13410
