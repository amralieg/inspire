# c125v2 review: scratch/c125h3 (REQ-593d) and scratch/c124f6 (REQ-1540, REQ-1541, REQ-1554)

Reviewer: Opus, read-only on product code. Date: 2026-12-20.

## Review 1: scratch/c125h3, 6342320789 vs 556b09604b (REQ-593d)

Verdict: APPROVE.

What changed: `appReadToken` in `app/backend/implementRoutes.js` now returns `P.personTokenOf(req)` instead of `req.dbToken`, and the source reads in `estimateYearly` (column list, money sample) use that token. The metric-view type check (`refuseMetricView` -> `refuseTableTypes`) already went through `appReadToken`, so it now also reads as the person.

Checks:
- Closing grep on the PUT /value/answers path: `estimateYearly` reads the source three times (type check, columns, money sample) and all three use the person token. `launchScopesOf` reads `__inspire_sessions` with the App token. That is a tracking table, so it is correct. `manualYearly` and `shape2Yearly` read no table.
- Sibling App-identity value routes: GET /value/yearly (`measuredYearlyOf`) already reads the source with `P.personTokenOf(req)` and gives no figure when there is no person token. Its `req.dbToken` read is the value ledger, a tracking table. GET /value/estimates, GET /value/totals and POST /value/run-review read only `__inspire_*` tables, the implement table or the model. POST /value/preview reads no data. No sibling reads a source table with the App token.
- `personTokenOf` on a person route gives the same token as before (the forwarded token, or `req.dbToken` when that is not the App token). Person routes behave as they did.
- 401 path: `appReadToken` throws before any source read. `estimateFailure` -> `sqlFailure` keeps the 401 because `statusCode` is set. The response body is `noPersonTokenBody` (error and policy details), with no figure. The test checks for a 401, no source read and no INSERT.
- Tests: `backend/test/req593dSourceReadsAsUser.test.js` passes 8/8 at head. With the head test file run against 556b09604b code, 4 fail (the 4 new REQ-593d PUT tests) and 4 pass (the earlier GET tests). So the new tests fail before the fix and pass after it.

Findings:
- Very Low: the driver-only answer (no `money.value`) still gives a figure with no person token. It reads no source table, so nothing leaks. Noted only to show the 401 covers data-driven figures, not typed-in ones.

## Review 2: scratch/c124f6, 745acc435 vs merge base 91f8fc928 (REQ-1540, REQ-1541, REQ-1554)

Verdict: APPROVE.

Checks:
- The calculations are unchanged. The diff touches no file under `app/backend/lib`, `app/frontend/src/lib` or `app/shared` (checked with `git diff --name-only`). The only logic edits are page and stepper wiring in `CalculateValueDialog.jsx` ('market' and 'outside' are now separate pages), a step-index label in `FormulaBar.jsx`, and the new `ValueBigNumber.jsx`. `ValueBigNumber.jsx` reuses `projectionRows`, `totalFormulaOf` and `ragOf`. Its "Profit over 3 years" is the sum of `projectionRows(...).net`, which equals `net_3y` (gross minus build cost minus 3 years of run cost). `req1540ValueUnchanged.test.mjs` pins `amountOf` and `projectionOf` and passes 3/3.
- Decided tests: 10 existing UI test files changed. Each change swaps an old label for the new plain label, or changes a step list from 8 to 7 steps because the owner asked for fewer steps: Kinds and Each kind are now one step, and the story and the terms are now one step. The terms page still exists. No assertion was removed or loosened. `c33Wz4PublicData` and `req507Macro` gained REQ-1554 assertions (2 questions, a what-this-does line each, Skip). The old-to-new assertion list is recorded in `walks/c122/c122b9.md` under D-C123-1.
- New tests fail before and pass after: `req1540PlainCopy`, `req1540ValuePage` and `c33Wz4PublicData` (one run, 3 files) pass 24/24 at head. With the head files run against merge-base code, 19 fail, covering every REQ-1540, REQ-1541 and REQ-1554 case.
- No names or paths: `backend/test/noCompanyNames.test.js` passes 11/11 at head.
- Copy is plain business language. Examples: "How does this make or save money?", "Compare with the wider economy?", "Use data your company already shares?", "What this does: ...", "Skip", "How we got this number", "Details for your data team" (the pickers sit in a closed details block). REQ-1554 is met: 2 choices plus Skip.

Findings:
- Medium (copy accuracy): in `FormulaBar.jsx`, the subtitle of the "Value in 3 years" tile changed from "after ramp-up" to "once it is fully up and running". The figure is the ramped 3-year sum (for example 40%, 70%, 100%), so the new text suggests full run rate for all 3 years. Suggested text: "as it ramps up". The number itself is unchanged.
- Low (test strength): test 3 of `req1540ValueUnchanged.test.mjs` returns early and passes when `origin/scratch/c122b9` is missing. It is missing in a normal clone and on CI, so the "no calc lib file changed" guard does not run there. Comparing against `origin/dev` or the merge base would make it bite. I checked the lib diff directly and it is clean.
- Very Low: the wireframe and result files went to the root `walks/c122/` and not `app/walks/`. A root `walks` folder already exists on dev.

## Not covered
- No live walk (a reviewer does not walk). The full suites were not run, only the files named above, at most 3 per run.
