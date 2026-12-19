# q1470 result (REQ-1470, High issue)
origin/dev (f039e503e) does not carry the fix: 66dfbc9ed / 79467491e are not ancestors of dev. Earlier branch scratch/c98_q1470g6r4 reported DONE but was never merged and is now behind dev (merge16).
REQ-1470 FIXED scratch/c98_q1470 974c21edc cherry-pick of 79467491e onto dev f039e503e; conflicts only in the 4 generated inspire_discover/inspire_generate notebooks (kept dev's), INSPIRE_LIB_SHA256 refreshed to 628c5049...; bundle script leaves no diff; the two agent notebooks are identical.
Root cause: the cell check for an App-built notebook never required a top-level VALUE_AT_STAKE_FORMULA, and preview validation relaunched a notebook whose run had stopped with InspireOutcomeMissing unchanged. Fix: implement_value_formula_problems in the cell check, a guard in _implement_preview.
Closing grep (inspire_lib.py): implement_value_formula_problems defined at 23484, used in _implement_cell_problems (64440), which is called from the preview path (63828).
Fail-first (pytest app/agent/tests/unit/v215_outcome_contract_test.py -k "formula or outcome_missing"): notebook from dev: 3 failed; with the fix: 3 passed. Local run, not serverless.
Pre-push: noCompanyNames.test.js 11 pass 0 fail; cmp of the two agent notebooks identical; bundle-agent-notebook.mjs leaves no diff. Not run: frontend build (no UI change); full CI (coordinator; node suites on GitHub CI per the hold).
REQ-1470 NOT-WALKABLE scratch/c98_q1470 974c21edc a fresh App has no discovered anomaly use case or notebook to preview (Discover plus Genie build is a multi-hour run); the 3 fail-first tests are the proof. The same fix code was installed and smoke-walked earlier on my-adp (q1470g6r4: run 662440660253173, 8 of 8 PASS at 1440x900 and 1280x800, 0 console errors, no 4xx/5xx). No new install here, so the my-aws walk was not repeated.
Assets created by this session: none (no App, job, folder or schema), nothing to delete (D-33).
DONE 99537578e
