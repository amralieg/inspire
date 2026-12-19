REQ-790 ALREADY-ON-DEV 8ca3bf98c app/frontend/test/ui/c36RunCurrency.ui.test.mjs: 5 tests, 5 pass, 0 fail (local run on origin/dev febd13410; node suite on GitHub CI not submitted, serverless node hold)
REQ-790 ON-DEV: CalculateValueDialog.jsx and ValueEditPanel.jsx show the run currency as a read-only label (data-run-currency); tests "REQ-790 2" and "REQ-790 5 and REQ-UPG-01 6" assert no Currency combobox in the value wizard or Edit value form. Closing grep: no Currency picker left under app/frontend/src (only the MEASURE_LABELS text label).
APP n/a (no code change needed)
NOT-WALKED (no live proof needed; no App created, nothing to clean up per D-33)
DONE c82978ea3
