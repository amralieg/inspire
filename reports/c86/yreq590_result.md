# yreq590 result (REQ-590)

REQ-590 PASS scratch/c98_yreq590 01670758d (= origin/dev, no code change). Already on dev: f99de2c25 (firstUseCaseAt in app/backend/lib/runSummary.js, step-results first_use_case_at at server.js:3860, fail-first test REQ-590 in app/backend/test/runSummary.test.js), merged by 275288353 and fa9b795b8; report briefs/req590_ttfuc.md.
Closing grep: first_use_case_at / firstUseCaseAt appear only in server.js (91, 3860), lib/runSummary.js (30, 38) and runSummary.test.js; one site, no other producer.
Local test at 01670758d: node --test backend/test/runSummary.test.js -> 5 pass, 0 fail.
Live proof (prior, on dev via 0425d5be9 and 77429d696): c104w48r2 walk run 39283249173989 on my-gcp, build v1.6.2-rc.7-dry/01c6a9641: GET /api/inspire/step-results 200 with results.first_use_case_at a valid timestamp, 1440x900 and 1280x800, 0 console errors, 0 4xx/5xx, shots REQ-590_desktop.png and REQ-590_laptop.png. The first_use_case_at lines are unchanged since, so no second scratch App was installed.
Ledger: app/docs/requirements/ledger.md line 929 still says OPEN; the coordinator can set it DONE with this evidence.
D-33: created no App, job, alert, dashboard or Genie space.
Lines added/removed: src 0/0, tests 0/0.
DONE 21009bc92
