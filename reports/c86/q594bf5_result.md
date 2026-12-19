# q594bf5 result (REQ-594b)
Step 1: origin/dev e32c4d162 already satisfies the row; no code change needed.
- Volume a year read from data: app/backend/lib/valueCasePlan.js (records_per_year scaled from days of data, line 235; total at 451); formula term sourced "data" vs "assumption": app/frontend/src/lib/valueModel.js line 20.
- Risk kind own wizard step: driversOn() in app/frontend/src/lib/valueWizard.js; CalculateValueDialog.jsx adds one driver:<id> page per ticked kind; risk_avoided is a plan driver (valueCasePlan.js line 21).
- Pin test app/frontend/test/c47pin_REQ-594b.test.mjs (commit 389411987): 3 tests, 3 pass on dev e32c4d162 (node --test, run here).
REQ-594b NOT-WALKABLE e32c4d162 the value dialog needs a use case with discovered data rows; a fresh scratch install has none and a discovery run exceeds the 5 min REQ-1088 limit, so no live walk was done and no App, job or dashboard was created (nothing to delete under D-33). The passing pin test on dev is the proof. The ledger row can be set DONE by the coordinator, or a walk queued after a discovery run exists.
Not worked on: live walk, ledger edit (coordinator owns it).
DONE e32c4d162
