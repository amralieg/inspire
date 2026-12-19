# q1406g7 (REQ-1406)

REQ-1406 PASS origin/dev f039e503e (no App change). The W09 "no first use case within 20 min" FAIL was a walk measurement fault; fix d2d69d9d2 (REQ-189 / REQ-1423, journey.mjs counts the Monitoring board [data-live-use-case], not Results rows) is an ancestor of origin/dev (git merge-base --is-ancestor: yes).
Earlier attempts (read, not repeated): q1406, q1406r1, q1406r2 (DONE 222c1dddc): live W09 walk of scratch build v1.6.2-rc.6 (origin/dev 92c9a45ed) on my-uae, first use case 237 s (1440x900, run 1077784427134165) and 216 s (1280x800, run 587606008171719) vs the 1200 s bar, 0 console errors, no 4xx/5xx, scratch assets deleted (D-33). The leftover-session-rows clause (PERMISSION_DENIED MODIFY) is a walk-principal grant gap on scratch tables (harness), not App code.
Test on this branch: node --test backend/test/walkTtfucSelector.test.js: 1 test, 1 pass, 0 fail (local, node v24).
Not run: a new serverless run. The node-suite hold (D-G13-14, REQ-1471) forbids serverless node suites; this row's only test is a node test. Cite GitHub CI for dev/this branch instead. The row is a walk-script measurement, already walked live on both viewports, so no new walk now (REQ-AUD-16). Nothing created by this session (no App, job or folder), so D-33 has nothing to delete.
Lines added/removed: src 0/0, tests 0/0.
DONE 271af5156
