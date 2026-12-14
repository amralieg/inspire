CI run 1058177750927259 (my-aws, dev 5f380d04e): 38 FAILED tasks. REAL = deterministic on both attempts and reproduced locally.
| test | class | evidence | fix |
| backend_1of4 themeContrast: text strength order (dark 13.09 > 5.64 > 6.62) | REAL | dark tertiary #b0b0b6 (556ba1f13) lighter than secondary #a3a2a8; c25Theme pins secondary | FIXED 0335ab268: tertiary #a2a1a7 (themeContrast, c23Theme, c25Theme 16/16) |
| backend_1of4,2of4,3of4,4of4 launchModelAccess L1-1/L1-3/L1-5, runAgain, routeOutputWrites, cc3 (shared cause) | REAL | module-level launch board (C69 joins a finished launch of the same session id) and run-check 60 s cache outlived the test reset; fails in file order, passes alone | FIXED 0015bb63f: board.clear and check-jobs clear in forgetSessionChecks (launchModelAccess 7, runAgain 10, routeOutputWrites 17, launchLedger 21 pass) |
| backend_1of4 CC-3 two simultaneous builds: 200,200 not 200,409 ; frontend_35 w55Concurrency (twice) | REAL | C67 board joined a running submit before the 409 guard | FIXED 0015bb63f: joinOnlyTold for implement/submit; second press after the 202 still joins (launchLedger); cc3 2/2, w55 pass locally |
| backend_3of4 showcaseRoutes: GET /api/run/launch/:p unexplained | REAL | route added by C65, absent from NOT_IN_DEMO | FIXED db5fd300e: scripts/showcaseRoutes.mjs entry; showcaseRoutes+c25DemoReads 14/14 |
| checks_1of1 leak (38 added lines) and backend_1of4 repoRoot (root lists reports) | REAL, one cause | root reports/ tracked on dev holds run ids; repoRoot allows only app/ | FIXED 3c26e58cc: git rm -r reports (files stay on lane branches); repoRoot, noCompanyNames pass |
| backend_3of4 inspireSetup: an incomplete install shows its banner and fails the job | REAL | C66-INST-NODEPLOY (d9bdd66d9) makes run() raise on ready false; the decided probe asserts run returns None | BLOCKED: only fix is changing that assertion (Amr's call, listed for amr-asks.sh) |
| backend_2of4 c32Stab2 RC7W-W1a-07 (twice, 8.03 s) | REAL | whole launch (26 serial calls after the checks) takes 8.5 s at 300 ms per call, over the 8 s launch answer window; passes with the window at 60 s | NOT FIXED: needs a serial-publish speedup, no fix in budget |
| backend_1of4 REQ-791 relationships under 2 s (2287 ms) | LOAD | one attempt, passes locally 25/25 | none |
| frontend 56 REQ-003, 57 fx94 Loading builds (twice), 58 r593 REQ-649 step 5 (twice) | LOAD | each passes locally (w55, REQ-003, fx94 9/9; r593 8/8) | none |
| frontend 10,14,15,16,22,23,36,37,43,44,52,54,64; frontslow Review 62744 vs 60000 ms | LOAD | single attempts: goto 30000 ms, 120000 ms timeouts, timing 3551/5593 ms | none |
| funit_1of6 PDF 121 s, funit_3of6 C38 872 ms vs 500, shell_3of12 spinner after 139-267 ms (twice), shell_8of12 fixed card | LOAD | timing thresholds on a busy pool; not reproduced | none |
NOT worked on: RC7W-W1a-07, inspireSetup assertion; frontend and shell/funit LOAD tasks have no code fix.
Do not merge reports/ into dev: it recreates the leak and repoRoot reds (take the 4 code commits, drop this file's commit).
SUBMIT-CI 3c26e58cc
BLOCKED inspireSetup decided assertion needs Amr; RC7W-W1a-07 not fixed; all other REAL reds FIXED
