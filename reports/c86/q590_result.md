# q590 result (REQ-590)

REQ-590 PASS scratch/c98_q590 f039e503e (= origin/dev, no code change). Already on dev: f99de2c25 (firstUseCaseAt in app/backend/lib/runSummary.js, step-results first_use_case_at at server.js:3860, test app/backend/test/runSummary.test.js), merged by 275288353 and fa9b795b8; TTFUC report briefs/req590_ttfuc.md.
Local test at f039e503e: node --test backend/test/runSummary.test.js -> 5 pass, 0 fail.
Live proof (earlier, not re-run by q590): c104w48r2 walk run 39283249173989 on my-gcp, build v1.6.2-rc.7-dry/01c6a9641, session 1797630837832686570: GET /api/inspire/step-results 200 with results.first_use_case_at a valid timestamp, 1440x900 and 1280x800, 0 console errors, 0 4xx/5xx, shots REQ-590_desktop.png and REQ-590_laptop.png; recorded in 0425d5be9 and 77429d696, both on dev. The first_use_case_at lines are unchanged between 01c6a9641 and dev (only unrelated server.js hunks differ), so I did not install a second scratch App.
Ledger note: app/docs/requirements/ledger.md line 929 still says OPEN; the coordinator can set it DONE with the evidence above.
D-33: created no App, job, alert, dashboard or Genie space.
Lines added/removed: src 0/0, tests 0/0.
DONE f039e503e
