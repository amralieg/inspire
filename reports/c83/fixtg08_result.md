T-G-08 NOT-REPRODUCED PASS-ON-BRANCH: scratch/c83_pre_mvpapp500d e3b89e15e. Both T-G-08 files (test/ui/c24DarkTheme.ui.test.mjs x4 runs, test/c25Theme.test.mjs) pass locally after npm ci in app/frontend and app/backend.
CAUSE-SEARCH: git diff b71a83a17 (dev at merge base) HEAD changes only app/agent/tests/unit/v141_app_shell_test.py (+61, Python test); no CSS, token or frontend src change on the branch, so no branch change can break T-G-08. Diff vs current dev ed6ed52b4 differs only by dev-newer files (ResultsOverview.jsx, artifactFiles.js, c75 test, dist hashes).
LIKELY: CI flake of the UI test (fixed 500ms wait for a 0.25s body background transition, plus pageErrors check) under load; no product fix made, no test weakened.
REPORTS: git ls-files reports on the branch is empty; nothing to git rm.
NEXT: rerun CI on serverless for the branch; if T-G-08 stays red, send the CI assertion text.
BLOCKED T-G-08 does not reproduce and no branch change touches it
