REQ-806 c66Wave812Labels.test.mjs PASS serverless run 1101694014109571 (my-gcp, environment v4, source = git archive of d5e928fd8, rc=0)
REQ-806 w63Scale600.ui.test.mjs PASS serverless run 562988532056861 (my-gcp, same source, rc=0, first row + long-task assertions held; 1 test, 0 failures)
Runs 1004852283077314 and 264494974501961 (w63) failed with page.goto ERR_CONNECTION_REFUSED: serverless Chromium cannot reach 127.0.0.1 or localhost; runner now picks a reachable host (ci_loopback.mjs, INSPIRE_TEST_HOST). Runner problem, no test or time bar changed.
Runner (new, none existed): app/scripts/live_walk/submit_ci.py, ci_job.py, ci_task.sh, ci_loopback.mjs. Usage: submit_ci.py --profile my-gcp --base /Workspace/... --ref <sha> test/ui/<file>
Assets created: none (no App, job, alert, dashboard, Genie space; only serverless one-off runs). Files left in the workspace folder c84ci under the user's home (not deleted: rm outside own scope).
NOT worked on: PDF export timing (fix806pdf).
DONE 390862f9f
