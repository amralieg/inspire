# fixcomputewait (C78-INSTALL-COMPUTE-WAIT, REQ-0851, REQ-1256)

Root cause: step_create_app_and_find_sp polled App compute 30 x 10 s (5 min) then raised "did not reach ACTIVE after 5 minutes". Cold starts take longer.

Sites (grep for compute_status / ACTIVE in inspire_installer.py and app/installer): one wait-for-ACTIVE site, app/installer/inspire_setup.py (inspire_installer.py has none).
After: that site calls shared helper _wait_for_compute; limit is the single constant COMPUTE_WAIT_LIMIT_S = 1800; progress line at least every 60 s (COMPUTE_PROGRESS_S). Closing grep for "after 5 minutes" outside tests: none. Not changed (different wait, non-goal): _deploy_once waits on deployment SUCCEEDED, 5 min.

Tests (app/installer/test/test_setup.py, fake sleep, no real time):
- new: compute ACTIVE after 360 s simulated is waited for, progress >= 6 lines; never-ACTIVE fails with message naming the limit and state.
- Fail before (src stashed): 3 failed (AttributeError: no _wait_for_compute / COMPUTE_WAIT_LIMIT_S).
- Pass after: 137 passed (whole file).
- FLAG: existing test test_compute_that_never_gets_active... asserted the literal "after 5 minutes"; the message is now derived from the constant, so that one substring was changed to f"{COMPUTE_WAIT_LIMIT_S // 60} minutes". No threshold or other assertion touched; needs coordinator/Opus approval as a decided-test change.

Lines: src +33 -22 approx, tests +30 -1 (see git diff --stat).
DONE ae96e84212067b66e3b4c52826eb10b75929e34f
