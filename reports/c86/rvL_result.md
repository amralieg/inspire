# rvL: Opus diff review of merge train L (origin/scratch/c98_mtrLr1 at 12c720cc5, merge-base d3e8b1a94 with origin/dev)

Scope: git diff merge-base..tip excluding reports/ and dist/: 5 files, +85 / -1 (src 3 files +55/-1, tests 2 files +29).

Checks
- (1) Decided tests: PASS. No assertion, threshold or expected value removed or weakened. walk516.mjs keeps the 60-200 px row bound (the 240 hunk was dropped, 4b34ab3db) and only adds a 2-line clamp check; test_serverless_ci.py and walk495.test.mjs only add tests.
- (2) 3000 ms bar: PASS. grep 3000 in the diff hits only Playwright timeouts 30000 in walk495.mjs; no 3000 ms bar touched.
- (3) Correctness: see findings. walk516 clamp check is sound (statement uses leading-[19px], so computed lineHeight is numeric). walk495 selectors match the frontend (data-wizard-footer in CalculateValueDialog.jsx, data-confidence-visual/level/step/data-on in ConfidenceMeter.jsx).
- (4) Leak gate: PASS. No customer, workspace, catalog or industry names, tokens, secrets or local paths in added lines (src or reports).
- (5) Notebooks: PASS. Both copies blob 930ae0c0d at the tip, 5,850,802 B (< 6,000,000 B), byte-identical.
- (6) Dead/duplicate code: see F1.
- Test run (1 file): L's new test appended to origin/dev's app/agent/tests/test_serverless_ci.py, run against origin/dev's runner: 31 passed (pytest, local, uv).

Findings
F1 Medium app/scripts/serverless_ci_runner.py:85 - train L's REQ-582 fnmatch "*/"+g hunk conflicts with origin/dev (CONFLICT in serverless_ci_runner.py and app/agent/tests/test_serverless_ci.py per git merge-tree); dev already replaced collect() with the REQ-1471 select_paths()/glob_matches() rule, which covers suite-parent-relative paths, so L's hunk is a duplicate implementation once merged and taking L's side would revert REQ-1471. Fix (train S): resolve serverless_ci_runner.py to origin/dev's version (drop L's hunk); in test_serverless_ci.py keep all dev tests and append L's test_files_filter_accepts_paths_relative_to_the_suite_parent (passes on dev's runner, 31/31).
F2 Low app/scripts/live_walk/test/walk495.test.mjs:2 - dryRun.mjs is imported in two separate statements on one line. Fix: one import { dryRunSuite, expectOn } from './dryRun.mjs'.
F3 Low app/scripts/live_walk/walk495.mjs:21 - the Recalculate lookup searches every open dialog (any.getByRole), so a Recalculate button in an unrelated dialog would be clicked. Fix: scope it to the dialog holding the value summary, or wait for the wizard footer dialog first and only click Recalculate when that dialog is absent.

Not reviewed: reports/ and dist/ content beyond the leak grep; walk495.test.mjs was not run (no Playwright in this clone; node suites go to GitHub CI per the serverless hold).
APPROVE
