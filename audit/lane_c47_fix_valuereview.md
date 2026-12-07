# lane/c47_fix_valuereview (C47-P0-03), base ffd03fb14

REQ-594m commit 0ff7aa7d7 removed every revenue-tied piece in valueReview.js: RUN_SHARE (10%), the revenue prompt line and "size of the business" rule, the revenue argument, bound, limit, plausibility, and the saved-review plausibility. The AI run review (one model call, scales, run_total, reason) was kept. Its own test is r594m_noRevenueBound.test.js.

| test | class | evidence | cause |
|---|---|---|---|
| valueRunReview.test.js:13, :35, :51, :58 | CONTRADICTION | REQ-594m, 0ff7aa7d7; updated in 45862daf5 | 10% bound, no-model limit, revenue in prompt, saved plausibility all removed |
| r594_plausibility.test.js:8, :20 | CONTRADICTION | REQ-594m, 0ff7aa7d7; updated in 45862daf5 | bound and plausibility gone |
| daws05RunReviewRoom.test.js:43 | CONTRADICTION | REQ-594m, 0ff7aa7d7; updated in 45862daf5 (reds on base as `actual undefined, expected 'within'`; local express missing, not the cause) | reply no longer has bound, plausibility, limit |
| r594_valueDialog.ui.test.mjs:60 | CONTRADICTION | REQ-782-02, bab3d9443 (`ready &&` dropped, bar on every step); updated in 12599d6dd | formula bar renders with an empty plan |
| r594_valueDialog.ui.test.mjs:81 | CONTRADICTION | REQ-824, 92c56d5c2 (fixture ramps 0.6M to 1.5M, slow, leads with projection_bars); updated in 07230df31 | chartSetOf slow ramp |
| valueOverlap.ui.test.mjs:34 (line 46) | CONTRADICTION | REQ-821b, ee884ee3a ($3.56M now $3.6M); updated in 4d7c477b9 | one decimal |
| valueWizardMeasure.ui.test.mjs:58 (line 62) | CONTRADICTION | REQ-821b, ee884ee3a ($2.39M now $2.4M); updated in 4d7c477b9 | one decimal |

No src change, no regen. valueWizardMeasure:43 (page.goto timeout) is ENVIRONMENT.
