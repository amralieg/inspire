# g590 result (REQ-590)

Branch scratch/c98_g590 from origin/dev d28e84d1d.

Step 1: origin/dev already satisfies the row. firstUseCaseAt / first_use_case_at landed in f99de2c25 (app/backend/lib/runSummary.js, step-results in app/backend/server.js, test app/backend/test/runSummary.test.js), merged in 275288353 and fa9b795b8. Closing grep: no commit after 01c6a9641 touches runSummary.js, runSummary.test.js or the first_use_case_at lines of server.js, so the code walked live is the code on dev.
Step 3: live proof already exists on a build containing this code: walk run 39283249173989 (my-gcp, build v1.6.2-rc.7-dry / 01c6a9641, session 1797630837832686570): GET /api/inspire/step-results 200 with results.first_use_case_at a valid timestamp, 1440x900 and 1280x800, 0 console errors, 0 4xx/5xx, shots REQ-590_desktop.png and REQ-590_laptop.png (source: reports/c86/c104w48r2_result.md, commit 0425d5be9, on dev). No re-walk: nothing changed since, so a second install and discovery would add cost and no evidence.
Not done: the measurement report briefs/req590_ttfuc.md named in the ledger is not in the origin/dev tree (not re-checked on other branches); the ledger records it as MEASURED (old median 207 s, p90 432 s, n=45; modelled 160/305/470 s).
D-33: nothing created (no App, job, alert, dashboard or Genie space).
Lines added/removed: src 0/0, tests 0/0.

REQ-590 PASS d28e84d1d firstUseCaseAt on dev since f99de2c25; live walk run 39283249173989 my-gcp build 01c6a9641 both viewports, 0 console errors, 0 4xx/5xx
DONE d28e84d1d
