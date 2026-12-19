# h1406 (REQ-1406)

REQ-1406 PASS scratch/c98_h1406 c873f7c8a (= origin/dev, no App change): already satisfied on dev. The W09 "no first use case within 20 min" FAIL was a walk measurement fault. Fix d2d69d9d2 (REQ-189 / REQ-1423: journey.mjs counts the Monitoring board [data-live-use-case], not Results rows) is an ancestor of origin/dev c873f7c8a (git merge-base --is-ancestor: yes). Closing grep: app/scripts journey.mjs:218-219 counts [data-live-use-case]; guard test app/backend/test/walkTtfucSelector.test.js exists on dev. The 3000 ms bar is untouched.
Live proof on file (not repeated): q1406r2 DONE 222c1dddc on my-uae, scratch build v1.6.2-rc.6 of dev 92c9a45ed (contains the fix): first use case 237 s (1440x900, run 1077784427134165) and 216 s (1280x800, run 587606008171719) vs the 1200 s bar, 0 console errors, no 4xx/5xx; xreq1406 DONE 65749d6aa reconfirmed.
Leftover session rows (PERMISSION_DENIED MODIFY): walk-principal grant gap on scratch tables (harness, same class as REQ-1403/REQ-1432), not App code.
Created by this session: nothing (no App, job, folder, run); D-33 has nothing to delete.
Lines added/removed: src 0/0, tests 0/0.
DONE c873f7c8a
