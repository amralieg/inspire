# wk33 result (REQ-662)
BUILD dry-run v1.6.2-rc.9 of origin/dev f45dcc13f (leak scan 0 hits), settings outside git. No code change yet.
INSTALL SUBMITTED my-gcp run 982568927607380 onto existing App inspire-c98-wk7 (no App created), catalog c98_wk8_inst, folder c98wk33.
NEXT: when TERMINATED SUCCESS: confirm App RUNNING, served asset hash = built hash, no App-SP job running, then walk REQ-662 (walk658_662.mjs, needs a finished run launched through the App; else pass --session) at 1440x900 and 1280x800, shots reports/c86/shots/REQ-662_<viewport>.png.
INSTALL 982568927607380 TERMINATED SUCCESS on my-gcp; App inspire-c98-wk7 RUNNING (deployment 01f1fbe3a1921e54b7e606501b6edd9d); deployed bundle and repo build both serve index-Cvo2vtHT.js; no App-SP run active.
WALK SUBMITTED my-gcp run 647611184187006 (walk658_662.mjs --only REQ-662 --built Cvo2vtHT, results /Workspace/Users/amr.ali@databricks.com/c98wk33r1walks/wk33r1_20261219T194347Z).
WAITING 647611184187006 my-gcp when TERMINATED: export results.json and shots from the results folder into reports/c86/shots/, write the REQ-662 row (PASS needs HASH and REQ-662 PASS at 1440x900 and 1280x800, 0 console errors, no 4xx/5xx), on FAIL root-cause and fix with a fail-first test, push, re-walk; then delete nothing (no App, job or space created by me), write DONE <sha>
WK33R2 START: branch from wk33r1 tip 80e7a8cc5; walk run 647611184187006 still RUNNING on my-gcp at 19:50Z.
WAITING 647611184187006 my-gcp when TERMINATED: export results.json and shots from /Workspace/Users/amr.ali@databricks.com/c98wk33r1walks/wk33r1_20261219T194347Z into reports/c86/shots/, write the REQ-662 row (PASS needs HASH Cvo2vtHT and REQ-662 PASS at 1440x900 and 1280x800, 0 console errors, no 4xx/5xx); on FAIL root-cause, fix with a fail-first test, push, re-walk; then DONE <sha>
WK33R3 START: branch from wk33r2 tip ac4591ec0; run 647611184187006 is INTERNAL_ERROR:FAILED on my-gcp, investigating.
