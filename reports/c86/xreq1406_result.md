# xreq1406 (REQ-1406)

REQ-1406 PASS scratch/c98_xreq1406 65749d6aa (= origin/dev, no App change): the W09 "no first use case within 20 min" FAIL was a walk measurement fault. Fix d2d69d9d2 (REQ-189 / REQ-1423: journey.mjs counts the Monitoring board [data-live-use-case], not Results rows) is an ancestor of origin/dev (git merge-base --is-ancestor: yes). Closing grep: journey.mjs:166-167 and walkc104w51.mjs:141 both use [data-live-use-case]; no data-use-case-row timing remains.
Live proof already on file from q1406r2 (DONE 222c1dddc, my-uae, scratch build v1.6.2-rc.6 of dev 92c9a45ed, which contains the fix): first use case 237 s (1440x900, run 1077784427134165) and 216 s (1280x800, run 587606008171719) vs the 1200 s bar, 0 console errors, no 4xx/5xx. q1406g7 (DONE 271af5156) reconfirmed on dev f039e503e. The 3000 ms bar is untouched.
Leftover session rows (PERMISSION_DENIED MODIFY): a walk-principal grant gap on scratch tables (harness, same class as REQ-1403/REQ-1432), not App code.
Test: node --test backend/test/walkTtfucSelector.test.js on this branch: 1 test, 1 pass, 0 fail (local). Node suite on GitHub CI, not serverless (hold D-G13-14, REQ-1471). No new walk: already walked live on both viewports; NOT-WALKABLE again would add nothing.
Created by this session: nothing (no App, job, folder, run), so D-33 has nothing to delete.
Lines added/removed: src 0/0, tests 0/0.
DONE 65749d6aa
