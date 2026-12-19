# q1470g6r1 result (continues q1470g6) (REQ-1470, High issue)
origin/dev did not carry the fix (checked: `git merge-base --is-ancestor 66dfbc9ed origin/dev` fails). The fix exists on scratch/c98_c104fx07 (66dfbc9ed, never merged); this branch carries it rebased on current dev.
REQ-1470 FIXED scratch/c98_q1470g6 79467491e cherry-pick of 66dfbc9ed; conflicts only in generated inspire_discover/inspire_generate notebooks, resolved by keeping dev's and refreshing INSPIRE_LIB_SHA256 (58c374d3...), bundle script leaves no diff, the two agent notebooks are identical.
Root cause and closing grep: see reports/c86/c104fx07_result.md on scratch/c98_c104fx07r1 (cell check `_implement_cell_problems`, guard inside `_implement_preview`, 4 call sites).
Fail-first (python -m pytest app/agent/tests/unit/v215_outcome_contract_test.py -k "formula or outcome_missing", notebook swapped to origin/dev): 3 failed; with the fix: 3 passed. Local runs, not serverless.
noCompanyNames.test.js passes. Not run: frontend build (no UI change), other suites (coordinator's serverless CI).
Live walk on my-gcp: NOT STARTED (no install run submitted yet). The c104fx07r1 session has its own walk on my-adp (run 140205232433636, App inspire-c98-c104fx07); its assets are not mine to delete.
Assets created by this session: none.
Run states: previous session ended with no run id; no install had been submitted. Continuing with build+install on my-adp.
WAITING none my-adp build wheels, assemble dry-run release, install as scratch App inspire-c98-q1470g6 via ~/inspire_kit/README.txt, walk anomaly preview
