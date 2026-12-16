C90-ACCEPT-DOUBLE branch fix/c91_acceptguard2 = origin/dev 22b3898d0 + cherry-pick of dbdd6ef16 (app/test only; reports commit skipped; no frontend src change, dist untouched). Code SHA 8cd6e0c98.
backend_4of4 PRE-EXISTING: req593a_identity "list names only routes that use the SP token" listed POST /api/run/check as stale. Same red on base e30ea6e91 and 5bd43ee1e3 (no branch code); fixed on dev by e74f6c2dd (green on 9b36d54fb and 1f7996a75). Branch was cut before it; rebasing on dev removes it. req593a passes locally on this branch (5/5).
frontend_38of64 PRE-EXISTING (timing flake): w63Scale600 REQ-806 "a task ran 1177 ms" (limit 1000). Green on base e30ea6e91, 83cf6f931, 5bd43ee1e, 9b36d54fb; test is frontend-only, branch changes only backend/lib/matchRoutes.js. Passes locally (6.7 s).
frontend_58of64, 13of64, 20of64, 12of64: final result json rc 0, no fails (green in the stored result); earlier attempt failures were load/timeouts, not branch code.
Branch tests: c35Accept 4/4 pass locally (REQ-579 + 3 C90-ACCEPT-DOUBLE incl. must-keep); noCompanyNames 9/9; notebook cmp ok; bundle script no diff.
Branch-caused reds: none found. No new code written beyond the cherry-pick.
Not done: live walks (non-goal); full CI rerun is the coordinator's.
DONE 97bda2548
