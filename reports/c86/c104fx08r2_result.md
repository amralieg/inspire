# c104fx08 result (REQ-1471)

Root cause: serverless has node but no npm. The runner (app/scripts/serverless_ci_runner.py) called `npm ci` for the shell and frontend suites (FileNotFoundError 'npm', an earlier the serverless profile run), and the shell tests import playwright, which only `npm ci` installs (ERR_MODULE_NOT_FOUND). When node was missing it silently ran the py suite in place of the requested suite, which lies about proof.
Choice: refuse clearly (simplest option that keeps the proof rule honest). Nothing installs packages at run time (CLAUDE.md section 5), and shipping node_modules as an artifact would need a built bundle plus a browser binary. Shell and frontend are GitHub-CI-only on serverless; backend still runs (node only); py and installer unchanged. A missing node for backend now refuses too, with no silent py substitute.
Files changed: app/scripts/serverless_ci_runner.py (new node_refusal(); npm ci, per-suite cwd and extra-flag code removed; REFUSED RuntimeError), app/agent/tests/test_serverless_ci.py (new test).
Lines: src +16 / -10, tests +13 / -0.
Test: test_shell_and_frontend_are_refused_with_a_clear_message_not_an_npm_crash in test_serverless_ci.py. Fails before the fix (21 passed, 1 failed), passes after (22 passed). noCompanyNames 11 pass, notebook cmp ok, bundle leaves no diff.

ROW REQ-1471 serverless refusal: PASS. Commit 1e355aa4e15ed0ea21df1f9b7351dd5fe1d12652, the serverless profile run 97401695154968 (suite shell) failed with: "RuntimeError: REFUSED suite shell is GitHub-CI-only: it needs npm ci and playwright, and serverless installs no packages at run time; use the GitHub CI job of this commit as its proof". No npm crash.
ROW REQ-1471 GitHub CI green for commit 1e355aa4e (run 50418450503): FAIL, see c104fx08r2 analysis below. workflow_dispatch run 50418450503 (ci.yml on this branch), queued 2026-12-19T00:29Z.
Created resources (D-33): none (no App, job, alert, dashboard or Genie space; only the CI runs above).


c104fx08r1 check at 2026-12-19 (elapsed ~2 min): CI run 50418450503 (head 1e355aa4e) still in_progress; 7 jobs already failed (notebook/size/embed/leak checks, python unit 2,4,6,9 of 10, frontend unit 1/6, backend node suite), 3 browser jobs pending. Logs are not downloadable until the run ends, so root cause (this change vs dev red) is not yet known. Serverless row stays PASS (run 97401695154968). No new resources created (D-33).


c104fx08r2 analysis of CI run 50418450503 (head 1e355aa4e, 8 failed jobs, logs read by a Haiku scout, closing grep by me):
- My defect (fixed): the leak scan flagged a 15-digit serverless run id I wrote in a comment of app/agent/tests/test_serverless_ci.py ("new non-synthetic 15-19 digit numbers: 1"). Run id removed from that comment. Closing grep of added lines vs origin/dev for 15-19 digit numbers in app/: 0 hits. The REQ-1460 run id on dev line 167 of the same file is on dev already, not mine.
- Infrastructure (not mine): python unit 4/10 died in checkout: apt "Failed to fetch the Microsoft apt mirror ... 403 Forbidden" (exit 100), no test ran. Notebook check step also prints "LEAK_SCAN_PY secret is missing" on this fork's workflow_dispatch run.
- Pre-existing on dev (not mine): dev run 50414951957 at aa1381c5c (my parent) failed the same jobs: backend node suite, frontend browser 4/4, python unit 2/10 and 6/10 and 9/10, frontend unit 1/6, notebook/embed check ("the web sources changed since the bundle was embedded"), release gate. No failing line names serverless_ci_runner or test_serverless_ci. Failing tests are embed drift (v141_app_shell_test, v173_dashboard_previous_run_test), genie widget range (rc3_build_warnings_test, v230_app_publish_honesty_test), backend node (table the App cannot read, tab-name text), browser (GR-5 1, C47-B12). Root cause of those belongs to dev, outside REQ-1471.
- Resources created (D-33): none.

ROW REQ-1471 leak-scan defect (run id in test comment): FIXED in this commit, CI re-dispatched on it.
Waited on CI run 50425370437; next step was: when it completes, compare its failed jobs with dev run 50414951957 (same set = pre-existing dev red, record and report DONE for the REQ-1471 runner change; any job naming serverless_ci_runner or the leak scan = fix at root)
