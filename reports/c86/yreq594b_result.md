# yreq594b result (REQ-594b)
Step 1: origin/dev 327664c63 already satisfies the row (earlier attempts q594b and q594bf5 reached the same finding); no code change.
- Volume a year read from data: app/backend/lib/valueCasePlan.js line 235 (records_per_year scaled from days of data), total at line 451; formula term source "data" vs "assumption": app/frontend/src/lib/valueModel.js.
- Risk kind has its own wizard step: driversOn() in app/frontend/src/lib/valueWizard.js line 147; CalculateValueDialog.jsx adds one driver:<id> page per ticked kind; risk_avoided is a plan driver.
- Pin test app/frontend/test/c47pin_REQ-594b.test.mjs (commit 389411987): 3 tests, 3 pass on dev 327664c63 (node --test, run here).
REQ-594b NOT-WALKABLE 327664c63 the value dialog needs a use case with discovered data rows; a fresh scratch install has none and a discovery run exceeds the 5 min REQ-1088 limit. The passing pin test on dev is the proof. No App, job, alert, dashboard or Genie space created (nothing to delete under D-33). Lines added/removed: src 0/0, tests 0/0.
Not worked on: live walk, ledger edit (coordinator owns it).
DONE 08d3ca099804627046095b7a8d2b413d08aa833b
