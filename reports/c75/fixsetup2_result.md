# fixsetup2 result (branch fix/c74_fixsetup)

Root cause: c9f1706a9 made install_redacted() raise whenever run() returned None. test_the_data_catalogs_are_a_notebook_widget_* (test_starter.py:627) drives the entry point with a stand-in run (`seen.append`, returns None) and expects failure None, so installer_1of1 went red with "notebook parameter has no value".
Fix: run() sets env["stopped_before_install"] = True and still returns None (the assertion added in test_redact.py is kept); install_redacted() raises only on that flag. Callers of run(): only install_redacted (grep of app/ and inspire_installer.py; rc_install.py/infra_install.py load the module but never call run()).
Test: test_an_empty_picker_runs_no_step_and_fails_the_job_through_the_entry_point (test_redact.py); it fails on c9f1706a9 (stand-in run returning None is reported as failure) and passes now.

FIX PASS local: python3 -m unittest test_redact test_starter in app/installer/test -> 60 tests OK (skipped=2); noCompanyNames 9/9 pass; cmp notebook ok; bundle-agent-notebook leaves no diff. Commit 07a9146f6 pushed to fix/c74_fixsetup (ls-remote verified).
CI BLOCKED: ci/submit_ci.py exists nowhere (not in the clone of origin, origin/dev, other branches, or on disk after the Arclet wipe), so label c75_fixsetup2 was not submitted. No CI run id.
RED COMPARISON BLOCKED: dev baseline 1052861646591303 (my-adp) was still RUNNING at the time of checking; the red list of 873957591798681 (frontend_*, frontslow, funit_1-3of6, backend_1-4of4, checks_1of1, installer_1of1) was not yet compared per task/line. Not done, not claimed.

CI 23667892916842 (my-adp, head 83e7b4af4): INTERNAL_ERROR, 71/174 tasks SUCCESS, 16 reds vs dev 1052861646591303, almost all 40-120 s timeouts (frontend_8 'a valid PNG logo previews' 40137 ms; shell_7 'a malformed link opens the page with its defaults' 120023 ms): a slow run per the coordinator. Per-task comparison against dev NOT done by me (coordinator stopped the wait); not claimed.
MERGED origin/dev into the branch (no rebase, no conflicts); bundle and notebook cmp unchanged; noCompanyNames 9/9; test_redact+test_starter 60 OK (skipped=2). Coordinator submits CI on another profile.
DONE da2a7f1d5d134a4c74f1f93ab88be8bcab403cce
