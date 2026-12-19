# hdgates: D-GATES (High issue)

Continued from origin/scratch/c98_xdgates and origin/scratch/c98_qtes (both DONE, fix not on origin/dev dc1836acb). Fix re-applied on current dev (cherry-pick of 3cabffcef, one test-file conflict resolved by keeping both sides).

- Root cause: app/scripts/serverless_ci.py gave every suite a 3000 s run timeout, below the measured 72 min of the full py suite (exit 143 at 41%).
- Fix: SUITE_TIMEOUT_S = {"py": 5400}, other suites 3000; --timeout resolves through suite_timeout(). SHA pinning and per-test --timeout=600 unchanged.
- Closing grep: the only 3000 in app/scripts/serverless_ci.py is DEFAULT_TIMEOUT_S.
- Fail-first: test_full_python_suite_budget_exceeds_the_measured_72_minutes on dev's serverless_ci.py: 1 failed; with the fix: tests/test_serverless_ci.py 34 passed.
- Pre-push: noCompanyNames 11 pass, notebook cmp ok, bundle leaves no diff. No UI change.
- Lines: src +13 -2, tests +7 -0.
- Not done: slot_run.sh (40 min wrapper) is a coordinator-side tool outside the repo; coordinator must give its full py gate a budget above 72 min or call serverless_ci.py with the new default. No xdist added. No App, job or alert created (nothing to delete).

D-GATES FIXED scratch/c98_hdgates ffcf3990bfc9a58cbee6151d0ab0c7c8737ef38c serverless_ci.py py budget 5400 s; fail-first test passes; live walk NOT-WALKABLE (CI script, no UI)
DONE ffcf3990bfc9a58cbee6151d0ab0c7c8737ef38c
