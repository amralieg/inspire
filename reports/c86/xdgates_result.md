# xdgates: D-GATES (High issue)

Continued from origin/scratch/c98_qtes (3cabffce, DONE, not on dev). Fix cherry-picked; re-verified here.

- Root cause: app/scripts/serverless_ci.py gave every suite a 3000 s run timeout, below the measured 72 min of the full py suite (same defect as the 40 min wrapper: exit 143 at 41%).
- Fix: one table SUITE_TIMEOUT_S = {"py": 5400}, others DEFAULT_TIMEOUT_S 3000; `--timeout` resolves through suite_timeout(). SHA pinning (40-hex, snapshot, SHA in run name) and the per-test --timeout=600 already exist and are unchanged.
- Closing grep: the only 3000 in scripts/serverless_ci.py is DEFAULT_TIMEOUT_S; no other script sets a suite timeout.
- Fail-first: test_full_python_suite_budget_exceeds_the_measured_72_minutes on dev code: 1 failed, 24 passed; on the fix: 25 passed.
- Pre-push: noCompanyNames 11 pass, notebook cmp ok, bundle leaves no diff. No UI change.
- Lines: src +13 -2, tests +7 -0.
- Not done: slot_run.sh (the 40 min wrapper) is a coordinator-side tool outside the repo; the coordinator must give its full py gate a budget above 72 min or call serverless_ci.py with the new default. No xdist added (no benchmark shows a gain).

D-GATES FIXED scratch/c98_xdgates e13bab823cacc7e9ca81f138dad6032db4f7d699 serverless_ci.py py budget 5400 s; fail-first test passes; live walk NOT-WALKABLE (CI script, no UI, no App created)
DONE e13bab823cacc7e9ca81f138dad6032db4f7d699
