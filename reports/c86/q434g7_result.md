REQ-434 FIXED scratch/c98_q434g7 f666474f7 product code already on dev (valueDisclaimer in ValueBox, ValueDisclaimer, StepSave.jsx:43 data-value-disclaimer, docgen caveats, xlsx/pptx); no product change needed
REQ-434-CARD PASS (earlier, q434nr6 run 1041283194649226, build v1.6.2-rc.9, 1440x900 and 1280x800); re-walk on final build owed
REQ-434-DRAWER PASS (same run, 2 disclaimer elements); re-walk on final build owed
REQ-434-EXPORT PASS (same run, xlsx and pptx hold the caveat); re-walk on final build owed
REQ-434-DIALOG FIXED-NOT-WALKED root cause: walk434.mjs stepped Next at most 8 times, but the Calculate wizard has data, kinds, one page per driver, market, adjustments, economics, story, terms (up to ~12 pages), so it stopped before the Terms page that holds [data-value-disclaimer] (StepSave.jsx:43). Fix f666474f7: WIZARD_MAX_PAGES = 24, and a 6 s wait for Next to enable (plan loading) before giving up. Closing grep: "i < 8 &&" has 0 hits in app/scripts/live_walk. Fail-first: scripts/live_walk/test/walk434.test.mjs new case fails on the old walker (1 fail), passes on the new (2 pass).
GATES: noCompanyNames 11/11 pass; both notebook copies identical (cmp); bundle-agent-notebook leaves no diff; no UI change so no frontend build.
WALK: deferred per brief (REQ-AUD-16, a screen row is walked last on the final build); the coordinator re-walks walk434.mjs on the final build. Nothing created (no App, job, schema, folder), nothing to clean up (D-33). The earlier schema c98_inst1410g._inspire left by q434nr6 is not mine, not dropped.
DONE f666474f7
