# W88: new backend CI failures since e98c48e0c, classified (base 4f7636988)

Placed under app/docs/audit/ (not audit/): repoRoot.test.js allows only the installer, README, LICENSE, CLAUDE.md and app/ at the root.

| test (file :: name) | class | cause |
|---|---|---|
| repoRoot :: root holds only the installer... | regression fixed in 82a5b5e6e | squashes w67/w68/w72/w74 added a root `audit/`; moved to app/docs/audit |
| customerJargon :: no backend message carries an internal term | regression fixed in eeaea7025 | d366d3128 put `[INSUFFICIENT_PERMISSIONS]` into the Lakebase refusal reply (implementRoutes.js:888) |
| plainSetupWords :: pages say color... | regression fixed in 65ef6421a | w65/w65b code comments said "colour" (ValueMap.jsx:38, ValueCharts.jsx:11) |
| c32Stab2 :: RC7W-W1a-07 launch checks run side by side | regression fixed in 23afee66b + d01f9d766 | d8719c206: empty `04_table_election` canonicalised to "Let go/inspire decide", so the label step ran (2 serial gateway model lists); 1618cf5a1: the readable-tables step listed the scope a second time, serially (cache sat on a derived req). Calls 13 -> 10, as on e98c48e0c |
| c23SecWire :: item 5: 600 readable tables launch | contradiction REQ-593d (fixture gap) | 1618cf5a1 adds the 600 names to the launch params; they pass 9,000 chars, so REQ-617 saves them in `__inspire_launch_params` (CREATE TABLE + INSERT). test/support/c23SecLaunch.js:40-64 mocks no non-probe statement, so 404. App is right; the fixture needs a mock for those two statements (not edited) |
| c43QueueMove :: C43-Q1, C43-Q2 (c43QueueMove.test.js:58, :76) | contradiction REQ-587b | cap of 1 running per session is now 2 |
| d6RunPlans :: 8 tests (:93 :107 :117 :125 :155 :163 :211 :264) | contradiction REQ-587b | same |
| d9RunsFix :: d9-4 (d9RunsFix.test.js:122) | contradiction REQ-587b | same |
| r8RunsQueue :: Q1 Q2 Q4 Q11 (:56 :65 :87 :104) | contradiction REQ-587b | same |
| daws05RunReviewRoom :: bound and plausibility pass through (:43) | contradiction REQ-594m | no revenue bound (passes at dc4127e93, fails at 0ff7aa7d7) |
| r594_plausibility :: i-04 (:8), i-06 (:20) | contradiction REQ-594m | same |
| valueRunReview :: 4 tests (:13 :35 :51 :58) | contradiction REQ-594m | same |
| valueTotalsOverlap :: 4 tests (:23 :27 :34 :41) | contradiction REQ-594j (and 594m for the out-of-band pair) | 0253cee84 makes an id-less plan no use case's own (valueTotals.js:64); w53ValueDup.test.js:13 asserts exactly that, while this file's fixture (lines 9-12) saves plans with no use_case_id. Both cannot pass. Passes at 4585d9a1f, fails at 0253cee84 |
| implementRoutes :: submit writes the spec then launches (:72, line 87) | contradiction REQ-628b | job name is `go/inspire - MVP - ...` (lib/jobNames.js); inspireImplement.test.js:1326 and genieNotebookJob.test.js:5 were updated to it, this file was missed |
| req529DatabricksAiWording :: identifiers and old job names (:52, line 54) | contradiction REQ-628b | same prefix |
| releasedTexts :: step named the released way (:46, line 54) | contradiction REQ-628 | the App owner tag is `go/inspire use case ...` (inspireImplement.js:3992); fixtures/released_main_texts.json:29,66 still hold "Inspire use case", and the test asserts they are equal. APP_OWNER_RE reads both |

Counts: regression fixed 4 tests (5 commits incl. the move), contradiction 30 tests, flaky 0.
Brief note: it lists the job-name prefix as kept for compat; REQ-628b ("Rename both") and the updated tests rename it, with the old prefix still matched. If the prefix must stay "Inspire AI", the three REQ-628b rows above become regressions and JOB_PREFIX flips, which breaks inspireImplement.test.js:1326 and genieNotebookJob.test.js:5.

## Follow-up (coordinator decisions)
- valueTotalsOverlap (4) now regression-class: fixed; an id-less plan is own unless the same plan is in several rows. w53ValueDup still passes.
- c23SecWire: fixture support/c23SecLaunch.js mocks the launch-params statements; passes.
- implementRoutes:72, req529:52, releasedTexts:46 stay REQ-628b contradictions (keep go/inspire).
