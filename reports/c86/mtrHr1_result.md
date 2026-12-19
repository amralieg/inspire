# mtrH result: merge train H onto origin/dev d3e8b1a94, branch scratch/c98_mtrH

Tip tested: 89b0272b3b4d4e27ce06b263458585acc0efa177 (code commits only; this result file is committed after it).
All 12 result files end DONE. Eight of them change no product code (walk scripts and result files only), four change code.

## Branches
- c98_c104w64r6 (REQ-620 REQ-668 REQ-670 REQ-671 REQ-760-c27): MERGED (walk670.mjs + result files, no conflict)
- c98_c104w71r3c1r3 (REQ-784 REQ-790): MERGED (result files, walk784_790.mjs; both rows already on dev, no code change)
- c98_c104w73sr8c1r1 (REQ-610 REQ-611 REQ-612 REQ-1471): MERGED with dev winning on walk612.mjs (dev ac7636658 is newer); walk610.mjs and results taken
- c98_c104w80c1r7 (REQ-427 REQ-432 REQ-433 REQ-434 REQ-523): MERGED with dev winning on walk432.mjs (dev e69012848, walked live) and walk434.mjs (dev 4b849e54b); walk427 + its test taken; walk432.test.mjs DROPPED because it tests the superseded branch walker (7/7 pass against the branch walker, 1/7 against dev's)
- c98_c104w83c1r3 (REQ-446 REQ-450 REQ-451 REQ-455): MERGED (walk450.mjs + results, no code change)
- c98_c104w90r9 (REQ-441a REQ-444-contract REQ-457a): MERGED with dev winning on walk457a.mjs (dev 0ae0bd7f3)
- c98_c104w91r14 (REQ-512b REQ-512d REQ-512f REQ-1471): MERGED with dev winning on journey.mjs (dev 957d7a324) and tablesGuard.mjs (dev 52005ba49); walk512b/d/f, walk512f.test.mjs, tablesGuard.test.mjs conflict resolved to dev's
- c98_c104w95r12 (REQ-593f REQ-593g REQ-593g-2): MERGED (agentPdf.js projection stays on a crowded page, new test in c34Req593f.test.mjs; dist rebuilt)
- c98_c104w96r8 (REQ-593g-3 REQ-594a REQ-594ab REQ-594b REQ-773): MERGED (walk594ab, walk593g3 + test, no code change)
- c98_c104w99r4 (REQ-594j REQ-594k REQ-595a): MERGED (value_persona_grade.mjs reasoning-model reply fix + test in c47PersonaGradeBody.test.js)
- c98_devp01r9 (REQ-048 REQ-067 REQ-071 REQ-076 REQ-079 REQ-313): SKIPPED conflicts with dev's newer serverless_ci.py, serverless_ci_runner.py and test_serverless_ci.py (dev has REQ-761-c27, REQ-1460 psycopg drop and the shell/frontend refusal); resolving would mean guessing intent. Branch is 872 commits behind dev.
- c98_devp04r6 (REQ-199 REQ-210 REQ-213 REQ-214 REQ-225 REQ-251 REQ-329 REQ-1460 REQ-1471): MERGED PARTLY: took the removal of the duplicated _implement_widget_read and _implement_group_by_substitutes in inspire_lib.py (dev had 2 definitions of each, now 1) and regenerated the notebooks; its serverless_ci*.py and test_serverless_ci.py hunks are SKIPPED (conflict with dev's newer runner, same reason as devp01r9)
- No branch SUPERSEDED-BY another: none of the 12 serve the same REQ as another in the list.
- No hunk edits an assertion, threshold or expected value of an existing test: the two changed existing tests (c34Req593f, c47PersonaGradeBody) are purely additive (diff checked).

## Generated files (after the merge)
- node scripts/bundle-agent-notebook.mjs from app/: empty diff (git status clean)
- gen_notebooks.py check: current (was stale after the dedupe, regenerated and committed)
- embed.py check: could not run, needs `--build` of app_shell web dist; not run (not touched by this train, listed as NOT done)
- notebook copies cmp-identical, 5,848,816 B each (< 6,000,000); all cells of the 3 notebooks pass ast.parse
- frontend dist rebuilt with npm run build and committed

## Raw pass counts (local, node --test)
- backend/test/noCompanyNames.test.js: pass 11 fail 0
- frontend/test/c34Req593f.test.mjs: pass 11 fail 0
- backend/test/c47PersonaGradeBody.test.js: pass 3 fail 0
- scripts/live_walk/test/walk427.test.mjs: pass 6 fail 0
- scripts/live_walk/test/tablesGuard.test.mjs: pass 8 fail 0
- scripts/live_walk/test/walk512f.test.mjs: pass 9 fail 0
- scripts/live_walk/test/walk594ab.test.mjs: pass 4 fail 0
- (walk tests need playwright: run with app/node_modules symlinked to frontend/node_modules, then removed)
- Failures also red on dev: none found. Python tests: pytest not installed locally; run on serverless (below).

## Serverless proof for the tip
- py (my-aws, a10_ports, v207_app_reads_after_build, r47_req396_threshold_pin, rc14_money_reporting_currency; the tests that read the deduplicated inspire_lib): run 565965416777087
- backend: NOT submitted. The serverless CI hold (D-G13-14) forbids node-suite runs until the REQ-1471 node fix is on dev (I found no such fix on dev). Node proof is the local counts above; GitHub CI for the pushed branch is the cited proof the hold asks for and was not checked by me.

## Cleanup (D-33)
Nothing created: no App, job, alert, dashboard or Genie space. Only the py serverless run above.


## Serverless py run read (mtrHr1)
- run 565965416777087 (my-aws, inspire-ci py 1/1, sha 89b0272b3): TERMINATED SUCCESS; pytest 66 passed, 0 failed, 1 warning (numpy DeprecationWarning), 11.18 s. Files: a10_ports, v207_app_reads_after_build, r47_req396_threshold_pin, rc14_money_reporting_currency.
- Failures compared with dev: none, so nothing to compare.
- Run sha 89b0272b3 differs from the merge tip f5d5fd5ff only by the docs commit (git diff --stat empty of code).
- backend suite on serverless: NOT submitted (D-G13-14 hold). GitHub CI for the branch not checked.
- Cleanup (D-33): nothing created by mtrHr1.

DONE f5d5fd5ffe7b3da0e7cac2dcd97a6f338633f002
