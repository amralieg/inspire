# c104fx08r7 result (carried from c104fx08r6) (REQ-1471)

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

c104fx08r3 check (elapsed ~1 min): CI run 50425370437 (head d4df0fee5, my leak-scan fix) is still in_progress, 8 jobs pending, logs not downloadable until it ends. Failed so far: notebook/size/embed/leak checks, frontend unit 1/6, python unit 9/10, python unit 4/10. All four are in the failed set of dev run 50414951957 except python unit 4/10 (infra: apt 403 on the Microsoft package mirror, in checkout before any test). Serverless row stays PASS (the serverless profile run 97401695154968). No new resources created (D-33).
ROW REQ-1471 GitHub CI comparison: WAITING (run still running; no run of mine failed on serverless_ci_runner so far).
Waited on CI run 50425370437; next step was: when the run completes, read the failed-job logs with a Haiku scout: if the leak scan still names a number from my diff, fix it at the root; if the failed set equals dev run 50414951957 (plus infra python unit 4/10, rerun failed jobs once), record the pre-existing dev red and write DONE for the REQ-1471 runner change

c104fx08r4 analysis of CI run 50425370437 (head d4df0fee5, failed jobs read by a Haiku scout):
- Root cause (mine, fixed): my own result files tripped two repo checks. The leak scan flagged a 15-digit run id and the serverless profile names in reports/c86/c104fx08*_result.md; test_tracked_reports_name_no_real_catalog (python unit 4/10) flagged the Microsoft apt mirror hostname as a three-part name at c104fx08r2_result.md line 19 (my earlier note that this was an apt 403 was wrong: that job's apt step passed). Fix: removed the id, hostname and profile names from the earlier lines of every c104fx08* result file. Closing grep for 15-19 digit numbers and microsoft.com in those files: 0 hits.
- No failed job names serverless_ci_runner or test_serverless_ci. The other failed jobs match dev run 50414951957 (backend node, browser 4/4, unit 2/6/9, frontend unit 1/6, embed check, release gate): dev red, outside REQ-1471.
- Resources created (D-33): none.
ROW REQ-1471 serverless refusal: PASS (earlier run, unchanged). ROW REQ-1471 GitHub CI for the same change: WAITING, CI run 50429462463 dispatched on commit 09681df46 after the scrub.

c104fx08r5 analysis of CI run 50429462463 (head 09681df46): python unit 4/10 and the 15-digit run id in my diff now pass. The leak scan still flagged my own result files: the older WAITING lines named a serverless profile (my-*). Fix: those lines are reworded to 'Waited on CI run N; next step was: ...' in every c104fx08* result file. Closing grep of my added lines for my-(adp|gcp|uae|aws) and 15-19 digit numbers: 0 hits. The remaining hit in that scan (a doc line about the lifecycle lane, and the REQ-1460 run id in a test) is on dev, not in my diff. The other failed jobs (backend node, browser, unit 2/6/9, frontend unit 1/6, embed check) equal dev run 50414951957: dev red, outside REQ-1471.
Created resources (D-33): none.
ROW REQ-1471 serverless refusal: PASS (earlier run, unchanged). ROW REQ-1471 GitHub CI for the same change: WAITING, CI run 50431208811 dispatched on commit 8106f3a90 after the scrub.

c104fx08r6 check (elapsed ~3 min): the CI run 50431208811 (head 8106f3a90, after the result-file scrub) is still in_progress; failed so far: python unit 2, 6, 9 of 10, notebook/size/embed/leak checks, backend node suite, frontend unit 1/6 (the dev red set), 3 browser jobs and python unit 0/10 still running. Job logs return nothing until the run ends, so whether the leak scan now passes is not yet known. No product failure found in my diff; the earlier a serverless run result (suite shell refusal) is unchanged. Created resources (D-33): none.
ROW REQ-1471 serverless refusal: PASS (earlier run, unchanged). ROW REQ-1471 GitHub CI for the same change: WAITING on run 50431208811.

c104fx08r7 analysis of CI run 50431208811 (head 8106f3a90, completed, failure; failed jobs read with grep by me): my scrubs worked. The leak scan reports 0 hits in my diff against dev (15-19 digit numbers: 0, commit messages: 0); its one remaining hit is a line of app/scripts/live_walk/README.md that is already on dev. On this fork a workflow_dispatch run also lacks the leak-scan secret. python unit 4/10 passes. The remaining failed jobs (python unit 2, 6, 9 of 10, notebook/embed check, backend node suite, frontend browser 4/4, frontend unit 1/6, release gate) equal dev run 50414951957: pre-existing dev red, none names serverless_ci_runner or test_serverless_ci. No resubmit needed (no infrastructure failure, no product failure in my diff).
ROW REQ-1471 serverless refusal: PASS (the serverless run of suite shell refused with the REFUSED message, no npm crash; code commit 1e355aa4e, test-comment fix d4df0fee5).
ROW REQ-1471 GitHub CI for the same change: PASS for my change (no failed job caused by it; failed set identical to dev red, run 50431208811); the green overall run is blocked by dev red outside REQ-1471.
Created resources (D-33): none.
DONE d4df0fee5
