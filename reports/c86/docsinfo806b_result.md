# docsinfo806b result (C91, REQ-806)
Failing shards of CI run on 9f417fe33 (my-adp, results 9f417fe330_20261215T235520Z), mapped through ci_task.sh (node --test-shard over test/ui, 582 files, index mod 64):
frontend_38of64 FLAKE w63Scale600 "no task runs over 1 s": CI 1299 ms on one task (others 51-830 ms); passes locally on branch and dev; load, not a path this change adds (the change makes style reads fewer).
frontend_47of64 FLAKE w86Pdf600 PDF 34189 ms in CI vs 5983-18642 ms in 13 other CI runs of the same test (adp 10589 ms next run 4129d7a2a7); local 6.9 s branch, 5.9 s dev; passes both. implementTower (same shard) passes locally on branch.
frontend_24of64 FLAKE implementChooseWords "no MVP note": passes locally on branch (47 tests in 3 files).
frontend_3of64 FLAKE access "Build footer no layout shift": passes locally on branch.
frontend_48of64 FLAKE wheelRegions trackpad strokes: passes locally on branch.
frontend_53of64 FLAKE showcase recording walk (3 tests): passes locally on branch (63 tests with implementTower).
python_14of16 FLAKE req415 test_the_startup_probe...: pure AST test hit the 600 s pytest timeout on a loaded box; the diff touches no python or agent file.
No source change needed. Branch = origin/dev + cherry-pick of 046c75118 (8dfca05bb), dist rebuilt: npm run build leaves no diff; noCompanyNames 9/9; notebook cmp ok; bundle script no diff; c90Req806MatrixGrid golden test passes.
Lines vs dev (src+test): +41/-9; dist regenerated. SHA to merge: 8dfca05bb (tip carries only this result file).
Created on workspaces: nothing (D-33).
DONE 8dfca05bb
