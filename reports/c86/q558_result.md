# q558 result (REQ-558, High feature)

Step 1: origin/dev already satisfies the row. The ledger row text (BUILDING, "not on dev", open sites implementRoutes.js:2605/:2613/:2827 + Retry on a 422) is stale: the fix landed on dev as 7c4689556 (agent: no date scales by period_days or one assumed year; a 4xx shows no Retry), 2695d8fec + d7021d59a (merge fix/c28_routes: measured yearly without a usable date), with fail-first tests a4d6ec313, 28f594652, acc091bfb.
Sites on dev: backend/implementRoutes.js:2849, :3075, :3483 (each answers 200 with period_days or one assumed year, no 422); frontend/src/lib/valueBulk.js:77 (4xx row is final, no Retry). Closing grep: `grep -rn "no date column" backend frontend/src agent` finds only openapi.yaml prose and tests, no refusal site remains.
Tests on this branch (= origin/dev 92c9a45ed), run locally: c28NoDateValue + c25NoDate + valueYearlyRoutes = 25 tests, 25 pass, 0 fail; noCompanyNames 11/11 pass; notebook cmp identical. No code change made, so no new commit beyond this file.

Live proof (step 3): NOT RUN in this session. The walk needs a scratch install on my-aws (wheels, release, installer) and a finished discovery run with a table that has no date column; neither exists and both exceed this 3600 s budget. The passing route and UI-helper tests on dev are the only proof so far. Recommend the coordinator treat REQ-558 as FIXED (tests) and queue one live walk (Kinds step on a no-date table, 1440x900 and 1280x800) if Amr wants the DONE-by-walk proof.

REQ-558 FIXED 92c9a45ed (origin/dev; fix d7021d59a, tests pass 25/25; live walk not run)
Created assets (D-33): none.
DONE 92c9a45ed
