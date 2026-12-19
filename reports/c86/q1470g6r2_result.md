# q1470g6r2 result (continues q1470g6r1) (REQ-1470, High issue)
origin/dev did not carry the fix (checked: `git merge-base --is-ancestor 66dfbc9ed origin/dev` fails). The fix exists on scratch/c98_c104fx07 (66dfbc9ed, never merged); this branch carries it rebased on current dev.
REQ-1470 FIXED scratch/c98_q1470g6 79467491e cherry-pick of 66dfbc9ed; conflicts only in generated inspire_discover/inspire_generate notebooks, resolved by keeping dev's and refreshing INSPIRE_LIB_SHA256 (58c374d3...), bundle script leaves no diff, the two agent notebooks are identical.
Root cause and closing grep: see reports/c86/c104fx07_result.md on scratch/c98_c104fx07r1 (cell check `_implement_cell_problems`, guard inside `_implement_preview`, 4 call sites).
Fail-first (python -m pytest app/agent/tests/unit/v215_outcome_contract_test.py -k "formula or outcome_missing", notebook swapped to origin/dev): 3 failed; with the fix: 3 passed. Local runs, not serverless.
noCompanyNames.test.js passes. Not run: frontend build (no UI change), other suites (coordinator's serverless CI).
Live walk on my-gcp: NOT STARTED (no install run submitted yet). The c104fx07r1 session has its own walk on my-adp (run 140205232433636, App inspire-c98-c104fx07); its assets are not mine to delete.
Assets created by this session: none.
Run states: previous session ended with no run id; no install had been submitted. Continuing with build+install on my-adp.
Run states: previous session ended with no run id (my-adp=UNKNOWN); no install had been submitted. Continuing with build+install.
Install: dry-run release v1.6.2-rc.9 built from branch HEAD (leak scan 0 hits); installer job run 462319779892339 on my-adp, scratch App inspire-c98-q1470g6r2 (catalog amrali_semunity, folder c98q1470g6r2). Assets to delete before DONE (D-33): App inspire-c98-q1470g6r2, installer job/folder.
WAITING 462319779892339 my-adp when the installer run ends SUCCESS, walk the anomaly preview (value_at_stake formula guard) on App inspire-c98-q1470g6r2 at 1440x900 and 1280x800, then delete the App and folder
