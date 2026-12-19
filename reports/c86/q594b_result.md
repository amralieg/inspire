# q594b result (REQ-594b)
Step 1: origin/dev f039e503e already satisfies the row (ledger row 941: volume a year read from data, risk step); no code change.
- Volume a year read from data: app/backend/lib/valueCasePlan.js line 235 (records_per_year scaled from days of data), total at line 451; formula term source "data" vs "assumption": app/frontend/src/lib/valueModel.js line 20.
- Risk kind has its own wizard step: driversOn() in app/frontend/src/lib/valueWizard.js; CalculateValueDialog.jsx adds one driver:<id> page per ticked kind; risk_avoided is a plan driver in valueCasePlan.js.
- Pin test app/frontend/test/c47pin_REQ-594b.test.mjs (landed in 389411987): 3 tests, 3 pass on dev f039e503e (node --test, run here). Earlier attempt: scratch/c98_q594bf5 (ba1fc0b7d) reached the same finding.
REQ-594b NOT-WALKABLE f039e503e the value dialog needs a use case with discovered data rows; a fresh scratch install has none and a discovery run exceeds the 5 min REQ-1088 limit. The passing pin test on dev is the proof. No App, job, alert, dashboard or Genie space created (nothing to delete under D-33).
Not worked on: live walk, ledger edit (coordinator owns it).
DONE f039e503e
