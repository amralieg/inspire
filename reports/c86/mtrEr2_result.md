# mtrEr1 (continues mtrE) result

Base: origin/dev 3814bbfd0. Branch scratch/c98_mtrE.

## Per branch
- c98_q1177r10 (REQ-1110 REQ-1177 REQ-1218): MERGED. Its server.js and valueTotalsMeasured.test.js hunks conflicted with dev's equivalent REQ-138 UNRESOLVED_COLUMN fix; dev side kept (no assertion of an existing test changed).
- c98_q1257 (REQ-1257): MERGED. frontend/dist conflicted (hashed renames); took dev's dist and rebuilt with npm run build; c66Wave812Labels.test.mjs conflict resolved by keeping both tests.
- c98_q1260g7 (REQ-1260 REQ-AUD-16): MERGED.
- c98_q1389g7 (REQ-1389 REQ-AUD-16): MERGED.
- c98_q1470 (REQ-1470): MERGED (newest; rebased on newer dev, result DONE, fail-first 3 failed to 3 passed).
- c98_q1470g6r4 (REQ-1470): SUPERSEDED-BY c98_q1470.
- c98_q248n (REQ-248): SUPERSEDED-BY c98_q248rb.
- c98_q248rb (REQ-248 REQ-489): MERGED (walk489.mjs comment hunk already on dev; dev side kept, walk444 comment taken).
- c98_q298 (REQ-298): MERGED. inspire_lib.py conflict was the generated INSPIRE_NOTEBOOK_ASSETS line; regenerated with embed.py write --notebook, gen_notebooks.py write, bundle-agent-notebook.mjs.
- c98_q348g7r3 (REQ-348): MERGED (adds 8 test lines to v144_contract_test.py, no assertion changed).
No hunk serving only a Medium/Low/Very Low row was identified; no existing assertion, threshold or expected value was edited.

## Build checks
- bundle-agent-notebook.mjs: empty diff. embed.py check: app_shell.b64 and notebook pins match. gen_notebooks: current.
- Both notebook copies cmp-identical, 5,850,802 B each (under 6,000,000). All code cells ast.parse OK.

## Raw local pass counts (node 24.22.1, python 3.12 venv)
- backend/test/noCompanyNames.test.js: 11 pass 0 fail
- backend/test/c806ReviewLoadTime.test.js: 8 pass 0 fail
- backend/test/preflightParity.test.js: 13 pass 0 fail
- backend/test/valueTotalsMeasured.test.js: 8 pass 0 fail
- frontend/test/c66Wave812Labels.test.mjs: 8 pass 0 fail
- frontend/test/ui/w86Pdf600.ui.test.mjs: 3 pass 0 fail
- agent/tests/unit/v144_contract_test.py: 95 passed, 2 skipped, 0 failed
- agent/tests/unit/v198_notebook_assets_out_test.py: 12 passed
- agent/tests/unit/v215_outcome_contract_test.py: 26 passed
(first v144/v215 run had 7 and 5 failures from a missing sqlglot in my venv; installed it, re-ran green.)

## Failures also red on dev
None observed.

## Serverless
- py suite, my-uae, tip c1852faae7b5fb3f3f7a4646bf8b0f29ac9d4b25 (files v144, v198, v215): run 426332564744212 (submitted --no-wait).
- backend suite on my-aws: NOT submitted. The serverless node-suite hold (D-G13-14, REQ-1471 node fix not on dev) forbids it. Local backend results are above; GitHub Actions showed no run for this branch at push time (gh run list empty), so the coordinator should trigger or accept the local counts.
- No App, job, alert, dashboard or Genie space created (D-33); only the CI run above.


## mtrEr1 continuation
- Run 426332564744212 (my-uae, py): FAILED, product failure not infrastructure: 2 failed 133 passed; v144_contract_test.py::test_the_merge_carries_actions_on_a_sql_engine and ::test_a_table_from_before_the_action_columns_does_not_get_them_added_on_a_sql_engine raised _duckdb.CatalogException: Macro Function with name "timestamp_micros" already exists. A second run (221134752356183) failed identically.
- Root cause: the train merged dev's REQ-229 harness line (CREATE OR REPLACE MACRO timestamp_micros) and q348g7r3's REQ-348 line (plain CREATE MACRO) into the same __init__. Fix: the REQ-348 line is now CREATE OR REPLACE (same file, one site; closing grep: 2 lines match MACRO timestamp_micros, both OR REPLACE). The two failing tests are the fail-first proof (red on c1852faae/3eec1df24, green now); no assertion changed.
- Local after fix: v144 + v198 + v215 together: 135 passed, 0 failed; noCompanyNames: 11 pass 0 fail; both notebook copies cmp-identical; bundle-agent-notebook.mjs leaves no diff.
- Created no App, job, alert, dashboard or Genie space (D-33).
- Serverless py proof of the fix: run 33742335736715 on my-aws, tip 1ccb5f925038bfa9be82b9f122ef2afe6b3c6b09 (files v144, v198, v215). Backend/node suite NOT submitted: serverless node-suite hold (D-G13-14) applies; GitHub CI for the branch is the node proof, local backend counts are above.

- mtrEr2: py run 33742335736715 on my-aws finished TERMINATED:SUCCESS for tip 1ccb5f925038bfa9be82b9f122ef2afe6b3c6b09 (files v144, v198, v215); commits after it are docs only. Created no App, job, alert, dashboard or Genie space (D-33). Not worked on: node suites on serverless (D-G13-14 hold; GitHub CI is the node proof).

DONE 1ccb5f925038bfa9be82b9f122ef2afe6b3c6b09
