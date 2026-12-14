REQ-793 slow-launch test (backend c37bRunCheck) FIXED 755508b0e: POST /api/run bound is now min(launch bound, run-check bound); the 42-min hang was only a missing backend npm ci in a fresh clone
REQ-793 launch button and Run again follow test (c65RunLaunchPoll) FIXED 755508b0e: LaunchPage follows by id via followLaunch(await apiFetch('/api/run')) and re-asks launch_pending
REQ-793 demo recording walk (showcase.ui) FIXED 755508b0e: passes after the dev merge and dist rebuild, no code change of its own
REQ-793 demo replay (showcase.ui) FIXED 755508b0e: same as above
Checks: noCompanyNames 9/9, notebooks cmp ok, bundle no diff; c37bRunCheck 9/9; c65RunLaunchPoll + launchPending.ui 8/8; two showcase tests 2/2. Full CI not run by me.
DONE 755508b0e
