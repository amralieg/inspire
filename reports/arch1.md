# arch1: upgfix2 RUN-2 desktop/light "archived run still in the default view" (INS-AMR-34)

Status: DONE (r2). Class: PRODUCT. Fix proven green in CI 483961451976818 (sha abe9418a3d). Live duplicate id on rc2g NOT confirmed (read-only repro not done).

## Classification
- Oracle: ops 92f2b95 coord47/walk/runs/runs_walk.mjs:177 `if (!first) return` (archive runs only in cell 1, so the other 5 cells never reach the check at :184); :182-184 clicks pane Archive then pollUntil (runs_helpers.mjs:41-44, 8 s, no reload) for the row to vanish. The oracle matches the ledger; not ORACLE-WRONG. Not HARNESS: no fixture/timing edit needed.
- Product defects (03ab448f3e94), plan_id repeats across sessions (e.g. pending-commerce-sales-transactions x4):
  1. app/frontend/src/components/RunPane.jsx:65 ctx has no sessionId, so runPlanClient.js:44 sends session_id undefined and backend runPlans.js:270-273 mine() takes the FIRST row with that plan_id (another session's).
  2. app/frontend/src/pages/RunsPage.jsx:203 pane row looked up by plan_id only; :246 pane id set by plan_id only; row key={run.plan_id} duplicates.
- Unexplained: screenshot shows Active count unchanged at 155. Consistent with a different session's row being archived; unverified.

## Changes (branch lane/c59_arch1, product repo amralieg/inspire)
- 44c883b2b6 test only: new RUN-2 test in app/frontend/test/ui/c52RunsStates.ui.test.mjs (two sessions share plan id; pane Archive must send the opened row's session and the row must leave). CI 270503456056420: FAIL (as intended).
- 570bd60106 fix RunPane ctx.sessionId + RunsPage pane id by session/plan. CI 290010074109972: STILL FAIL (cause not visible: result JSON has titles only).
- d705750bf7 row key by session/plan (duplicate React keys suspected as the remaining cause). CI 516708995669586: RUNNING at handoff.
- Size: src +4 -4 (net 0), tests +~20 -0.

## Not done
Confirming green on 516708995669586; if still red, get the assertion message (run the test locally with npm ci, or add messages); live duplicate-id check on rc2g; ops clone (not needed, class not HARNESS).

## r2 (resume)
- CI 516708995669586 stayed red. Cause (reproduced locally, npm ci in app/frontend and app/backend): the product fix was already right; my new test miscounted, `getByText('Dom-A')` matches 3 elements in a row, not 1.
- abe9418a3d test: assert the remaining row count via `[data-run-row="dup"]` (1) plus Dom-A present. The assertion that the pane archives session 5002 and Dom-B leaves is unchanged.
- Fail-before / pass-after, locally: src at 03ab448f3e94 fails "the pane archives the session of the row that was opened"; with the fix the file passes 5/5.
- CI 483961451976818 (uifile c52RunsStates.ui.test.mjs): SUCCESS. Earlier fail-first: 270503456056420 FAIL.
- Size: src +4 -4 (RunPane.jsx 2 lines, RunsPage.jsx 3 lines, net 0), tests +21 -0 (+ 2 lines in the mock). Branch lane/c59_arch1 SHA see row.
- Not done: live duplicate-id check on rc2g; Active count unchanged at 155 in the screenshot is consistent with another session's row being archived, but unverified.
