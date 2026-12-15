# C78-INSTALL-COMPUTE-WAIT (REQ-0851)
Root cause: fixed 5-minute (30 x 10 s) compute and deployment waits are shorter than a normal App compute start.
Fix (app/installer/inspire_setup.py): new `_wait_compute`; `_deploy_once` and it wait up to 20 min (APP_WAIT_MINUTES), progress at most once a minute, injectable `sleep`. ERROR fails at once; STOPPED is started once, then fails after a 60 s grace.
Sites: compute and deployment waits changed. Not changed: `_update_app` (2 min, non-fatal note) and the model check, which are not start waits. No embedded copy of the old message elsewhere (closing grep empty).
Tests (app/installer/test/test_setup.py): 4 new (STARTING 6 min then ACTIVE, ERROR at once, STOPPED after start, bound, deployment 6 min / FAILED). 6 fail on old code, 139 pass on new.
Existing tests touched: expected text "after 5 minutes" -> new wording and `polls_to_succeed` 99 -> 999 (the wait bound moved; no threshold weakened).
Lines: src +48/-30, tests +58/-1.
DONE cd991b25a2195586bc17a276640b810676117a89
