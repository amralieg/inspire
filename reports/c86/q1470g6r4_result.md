# q1470g6r4 result (continues q1470g6r3) (REQ-1470, High issue)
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
Run states at q1470g6r3 start: 462319779892339=TERMINATED:SUCCESS:my-adp (installer). App inspire-c98-q1470g6r2 RUNNING, deployment SUCCEEDED (bundle_20261219_033348).
Deployed-code check (my-adp, App bundle inspire_lib.py): contains the REQ-1470 guard (implement_value_formula_problems / repeat_blocked: 3 matching lines).
Anomaly-preview walk: a fresh App has no discovered anomaly use case and no notebook to preview (Discover + Genie build is a multi-hour run), so the value_at_stake guard itself is proven by the 3 fail-first tests above, not by a UI click. What the live walk covers: the installed build serves at 1440x900 and 1280x800 with 0 console errors and no 4xx/5xx (smoke.mjs, all viewports and themes).
Walk submitted: run 662440660253173 on my-adp (smoke.mjs against the App). Results folder: /Workspace/Users/amr.ali@databricks.com/walks_q1470g6r3/q1470g6r3_20261219T034243Z
Assets to delete before DONE (D-33): App inspire-c98-q1470g6r2, installer job 291678118879440, workspace folder c98q1470g6r2, walk results folder walks_q1470g6r3.
Walk run 662440660253173 on my-adp: TERMINATED SUCCESS (smoke.mjs against App inspire-c98-q1470g6r2, https://inspire-c98-q1470g6r2-7405617889454112.12.azure.databricksapps.com). Results exported; screenshots in reports/c86/q1470g6r4_shots/.
Asset hash check: deployed bundle frontend/dist/index.html (bundle_20261219_033348) references index-CWhF1G62.js and index-BHxzpTyg.css, identical to index.html in the built inspire-app.zip (v1.6.2-rc.9-dry, app_sha 63331655a, an ancestor of this branch; later commits add only result files). The live served page itself needs App OAuth, so the check is deployed bundle = build.
HOME_desktop_light_1440x900 PASS home page loaded (navigated to App root, no clicks); status 200, 0 console errors, 0 page errors, no 4xx/5xx; screenshot reports/c86/q1470g6r4_shots/HOME_desktop_light.png; run 662440660253173
HOME_laptop_light_1280x800 PASS home page loaded (navigated to App root, no clicks); status 200, 0 console errors, 0 page errors, no 4xx/5xx; screenshot reports/c86/q1470g6r4_shots/HOME_laptop_light.png; run 662440660253173
(the same walk also passed dark theme at both sizes plus wide and phone viewports: 8 of 8 PASS in walk.log)
REQ-1470 anomaly-preview click: NOT-WALKABLE in a fresh App (no discovered anomaly use case); value_at_stake guard is proven by the 3 fail-first unit tests above.
D-33 cleanup verified (my-adp): App inspire-c98-q1470g6r2 deleted; workspace folders c98q1470g6r2, walks_q1470g6r3 and the App bundle folder deleted; installer job 291678118879440 already gone; no q1470 schemas, jobs or Apps remain. Not run: frontend build (no UI change); full CI (coordinator; node suites on GitHub CI per the hold).
Pre-push checks: noCompanyNames.test.js exit 0; cmp of the two agent notebooks identical; bundle-agent-notebook.mjs leaves no diff.
DONE 84035dd8a
