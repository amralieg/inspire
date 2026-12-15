# fix806f (C70-DOCSINFO-REQ806, REQ-806)
Branch fix/c88_fix806f (from fix/c86_fix806d 43d0f6624, scratch/c86_fix806e merged, fast-forward). Fix commit d0b7384d3. Lines: src +49 -17, tests +46 -0 (dist regenerated).

1. frontend_38 REQ-806 (REAL, fixed): CI first paint passed; the red was "a task ran 1203 ms" after Show all 600. A CPU profile (4x throttle) of the click shows one sync task: about 580 light rows as React elements (dev element creation was the biggest part) plus a second page body pass from a setState during render (row-limit reset). Fix: light row chunks are one display:contents element each, filled with plain DOM in a layout effect (same attributes, click and Enter open the reader); the row limit is tied to a list generation (A, B, A = 3 generations, so REQ-619 still resets). At 4x throttle the click task went 1015-1142 ms to 665-767 ms (old code at 5x: 1587 ms). The row count is still 600 inside the click task, so the decided test's count assertion holds. A transition was tried and rejected: the decided test and reqAud01 expect the full list when the click resolves.
   Proof: new test/ui/w63ShowAllLightRows.ui.test.mjs fails on 43d0f6624 ("580 light rows sit in 0 chunk elements") and passes on the fix. w63Scale600, req619FilterChunk, reqAud01ValueShortlist, c25Scale600, helpMeChoose, implementScope all pass locally. Thresholds and the decided test are unchanged.
   Risk left: the pre-paint mount task is ~700-1000 ms at 4x (CI saw 708); it was not changed.
2. frontend_27 dataFilterDialog "Copy is offered" (FLAKE): red on dev c048bab06 locally with the same assertion; green on the branch.
3. frontend_45 implementSteps (FLAKE): green on branch and on dev locally (3-file run).
4. frontend_55 c24DarkTheme backdrop (FLAKE): green on branch and on dev locally; this change has no CSS or theme edit.
Gates: npm run build ok; noCompanyNames 9/9; notebooks cmp equal; bundle-agent-notebook leaves no diff; app_shell embed untouched (no change there). Temporary dev worktree removed. No App, job or Genie space created.
Not done: serverless CI on the fix (coordinator runs it).
DONE d0b7384d3
