# merge16r1 result (REQ-1454, REQ-1462)

Branch scratch/c98_merge16, built from origin/dev 0c118ff2a. Every branch result file read first; all 18 ended DONE.
Net change vs dev: 11 files (a one-line lib fix, one test assertion, two walk scripts, regenerated notebook copies). Most branches add only reports/ on top of their merge base, so their merge commits are empty.

| branch | status | REQ ids |
|---|---|---|
| q288g7 | MERGED (no code delta vs dev) | REQ-288 REQ-1471 REQ-AUD-16 |
| q331g7r1 | MERGED (no code delta vs dev) | REQ-331 |
| qe2e01r5 | MERGED (no code delta vs dev) | REQ-E2E-01 |
| a0wm1br1 | MERGED (no code delta vs dev) | REQ-393 REQ-634 REQ-1394 REQ-1408 |
| a0wm1cr4 | MERGED (no code delta vs dev) | REQ-471 REQ-1260 |
| c104w02sr2 | MERGED (no code delta vs dev) | REQ-223 REQ-229 REQ-230 REQ-232 REQ-238 |
| c104w03sr2 | MERGED (no code delta vs dev) | REQ-250 REQ-253 REQ-261 REQ-264 REQ-271 |
| c104w05r5 | MERGED, conflict on INSPIRE_LIB_SHA256 pin in 4 notebooks, resolved by regenerating the pin | REQ-317 REQ-320 REQ-321 REQ-330 REQ-331 REQ-793 |
| c104w06r4 | MERGED (no code delta vs dev) | REQ-340 REQ-348 REQ-374 REQ-421 REQ-426 |
| c104w07sr2 | MERGED (no code delta vs dev) | REQ-616 REQ-1469 |
| c104w110r11 | SKIPPED: conflicts in app/scripts/live_walk/journey.mjs and test/walkpick.test.mjs; it replaces dev's pickReviewRow (REQ-554, REQ-1170) with firstCalcUc and would drop dev's existing tests, which needs a guess at intent | REQ-BIG-01 REQ-E2E-01 REQ-UPG-01 |
| c104w111r1sr4 | MERGED (no code delta vs dev) | REQ-456 |
| c104w13r6 | MERGED (no code delta vs dev) | REQ-070 REQ-785 REQ-786 REQ-791 REQ-0841 |
| c104w14r1 | MERGED (no code delta vs dev) | REQ-0850 REQ-0874 REQ-0885 REQ-0966 REQ-1018 |
| c104w21r1sr1 | MERGED (no code delta vs dev) | REQ-102 REQ-189 REQ-1199 REQ-1200 REQ-1201 REQ-1205 REQ-1208 REQ-1231 |
| c104w22sr7 | MERGED (no code delta vs dev) | REQ-1110 REQ-1209 REQ-1212 REQ-1213 REQ-1217 REQ-1222 |
| c104w26sr3 | MERGED (no code delta vs dev) | REQ-003 REQ-1234 REQ-1392 REQ-1395 REQ-1397 REQ-1399 REQ-1400 REQ-AUD-03 |
| c104w29 | MERGED (no code delta vs dev) | REQ-147 REQ-225 REQ-241 REQ-247 REQ-1088 REQ-1231 REQ-1441 |

No hunk editing an existing assertion, threshold or expected value was taken or dropped (the one test change adds an assertion line).

## Post-merge checks (app/)
- bundle-agent-notebook.mjs: after regenerating the lib pin (gen_notebooks.py write) it leaves no diff; embed check passes; generated notebooks current.
- Both dbx_inspire_ai_agent.ipynb copies cmp-identical, 5,872,691 B (< 6,000,000); all 6 notebooks: every code cell ast.parse clean.
- backend/test/noCompanyNames.test.js: pass 11, fail 0.
- app/agent/tests/unit/v140_implement_test.py (the only test file changed; added REQ-330/331 assertion): merge16 59 failed / 451 passed; origin/dev 59 failed / 451 passed. The same 59 fail on both (local venv lacks sqlglot), so none comes from the merge.
- Node suites and the rest: GitHub CI workflow_dispatch on the pushed branch, run https://github.com/amralieg/inspire/actions/runs/50445080156 (no serverless node run, per the hold).
- Created assets: none (no App, job, alert, dashboard or Genie space). No live walk run; this is a merge-only row.

## CI verdict (merge16r1)
GitHub CI run 50445080156 on merge16 tip 1d486231 concluded failure. Dev run 50449055194 (dev 9510676c2, which already contains merge16 as an ancestor) fails the identical job set. Per-failure grep of both logs shows every failing test also red on dev (counts of each marker equal in both logs), so none comes from the merge:
- leak scan (5 added-line hits, 67 unpushed-commit-message hits): notebook/leak job and release gate, red on dev
- python unit: v166_names_bound_once_test (3/10), rc3_build_warnings_test (6/10), v230_app_publish_honesty_test (9/10), red on dev
- frontend unit 3/6: liveWalkDryRun, "Cannot find package 'playwright'", red on dev
- frontend browser 2/4, 3/4, 4/4 (Maximum update depth, runs list in Review & start, page overflows by 23px), red on dev
- backend node suite 8 of 4790: exactJsonSites, personReads, pluralText, repoRoot, req529DatabricksAiWording, showcaseRoutes, tabNames, red on dev
Not worked on: fixing these dev-wide failures (outside merge16 scope; c104w110r11 SKIPPED row stays skipped).
Created assets: none.

DONE eb89207e3aaf4096a36ddbf1aa1954ba0443be8b
