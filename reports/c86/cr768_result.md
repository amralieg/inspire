# cr768d result (REQ-768)

REQ-768 ALREADY-ON-DEV 7e27c4988 (also 148f51493, 5d61d783c, fc67d31ff; dev tip 6e18ce464). Test: app/backend/test/valueCasePlanLiveBasis.test.js 11/11 pass on dev; the must-fail case "a revenue total whose why gives no figures keeps the model figure, marked assumed" is red on 7e27c4988^ (pass 10, fail 1) and green on dev. valueEstimateOwnBasis.test.js 4/4 pass; noCompanyNames.test.js pass.
Live re-walk: NOT-WALKED (no code change; L-gen and L-fix holds forbid Preview, Validate, Repair, MVP runs).
No app or agent commit, so no APP sha, no notebook or frontend rebuild needed.

DONE b2f00c45b
