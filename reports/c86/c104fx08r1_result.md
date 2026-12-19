# c104fx08 result (REQ-1471)

Root cause: serverless has node but no npm. The runner (app/scripts/serverless_ci_runner.py) called `npm ci` for the shell and frontend suites (FileNotFoundError 'npm', an earlier the serverless profile run), and the shell tests import playwright, which only `npm ci` installs (ERR_MODULE_NOT_FOUND). When node was missing it silently ran the py suite in place of the requested suite, which lies about proof.
Choice: refuse clearly (simplest option that keeps the proof rule honest). Nothing installs packages at run time (CLAUDE.md section 5), and shipping node_modules as an artifact would need a built bundle plus a browser binary. Shell and frontend are GitHub-CI-only on serverless; backend still runs (node only); py and installer unchanged. A missing node for backend now refuses too, with no silent py substitute.
Files changed: app/scripts/serverless_ci_runner.py (new node_refusal(); npm ci, per-suite cwd and extra-flag code removed; REFUSED RuntimeError), app/agent/tests/test_serverless_ci.py (new test).
Lines: src +16 / -10, tests +13 / -0.
Test: test_shell_and_frontend_are_refused_with_a_clear_message_not_an_npm_crash in test_serverless_ci.py. Fails before the fix (21 passed, 1 failed), passes after (22 passed). noCompanyNames 11 pass, notebook cmp ok, bundle leaves no diff.

ROW REQ-1471 serverless refusal: PASS. Commit 1e355aa4e15ed0ea21df1f9b7351dd5fe1d12652, the serverless profile run 97401695154968 (suite shell) failed with: "RuntimeError: REFUSED suite shell is GitHub-CI-only: it needs npm ci and playwright, and serverless installs no packages at run time; use the GitHub CI job of this commit as its proof". No npm crash.
ROW REQ-1471 GitHub CI green for the same commit: PENDING. workflow_dispatch run 50418450503 (ci.yml on this branch), queued 2026-12-19T00:29Z.
Created resources (D-33): none (no App, job, alert, dashboard or Genie space; only the CI runs above).


c104fx08r1 check at 2026-12-19 (elapsed ~2 min): CI run 50418450503 (head 1e355aa4e) still in_progress; 7 jobs already failed (notebook/size/embed/leak checks, python unit 2,4,6,9 of 10, frontend unit 1/6, backend node suite), 3 browser jobs pending. Logs are not downloadable until the run ends, so root cause (this change vs dev red) is not yet known. Serverless row stays PASS (run 97401695154968). No new resources created (D-33).

Waited on CI run 50418450503; next step was: when the run completes read the 7 failed jobs' logs (ids in gh run view --json jobs); if they also fail on dev (dev run 7a5a087 / aa1381c) record as pre-existing, else fix at root with a fail-first test; set DONE <sha> only when CI is green for the commit
