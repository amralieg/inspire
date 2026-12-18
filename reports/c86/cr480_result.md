# cr480 result (REQ-480)
REQ-480 ALREADY-ON-DEV 650f86f68 (code 95e51a716 + 21fca53fa; fail-first tests 69d8b45a5, cd4fca079). Tests run on origin/dev 13275e3df: backend/test/valueRunReview.test.js, frontend/test/ui/valueRunReviewCall.test.mjs, frontend/test/ui/valueAllRunsPanel.ui.test.mjs = 18 tests, 18 pass, 0 fail; backend/test/noCompanyNames.test.js 11 pass, 0 fail.
REQ-480 ON-DEV: all-runs panel shows totals only (no By run bar, no per-run table); each run total is a run-value box, green calculated, amber estimated, grey "Not calculated"; every run total is AI-checked through POST /api/inspire/value/run-review (bound = 10% of revenue, plausibility returned).
REQ-480 SUPERSEDED-PART: the "20+M" display cap was removed by REQ-594i (21fca53fa) and is pinned by the decided test "25,000,000 renders as the real amount, no cap" (valueAllRunsPanel.ui.test.mjs). Restoring it would reverse that test, so it is not changed; the "does not look silly" goal is carried by the AI run bound. Amr can reverse REQ-594i if he wants the cap back.
REQ-480 NOT-WALKED: no live walk (row is already on dev and covered by tests; the all-runs screenshot kwalk/req480_value_all_runs.png is not re-taken). No App, job, alert, dashboard or Genie space was created.
No code change, so no notebook regeneration or npm run build was needed.
Env notes: GitHub rate-limited the clone, so the repo was seeded from a sibling clone; its origin/dev was 13275e3df and a fresh fetch from GitHub failed (unpack-objects), so dev may have moved. The coordinator should rebase before merging if it did.
APP none
DONE 5e98aab0e
