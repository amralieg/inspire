# merge3 result (branch scratch/c98_merge3, base origin/dev ba73e79be)
Merged (git merge --no-ff, reports stripped): ft12 (b5ea5f254), ft19 (c4fe05293), ft21 (c5fda48ab, REQ-095), ft24 (a92aa46fc, REQ-237).
NOT merged: merge2 (origin/scratch/c98_merge2 has no reports/c86/merge2_result.md in any commit, so no DONE line). Commit b47e9f603 is already an ancestor of origin/dev; none of the four branches add it; no installer 5-minute give-up test touched.
No assertion, threshold or expected-value edit in any merged test hunk (git diff of removed lines in test files: none). Conflicts: generated notebooks (ft24) regenerated, frontend/dist (ft21) rebuilt.
Notebooks: gen_notebooks.py write, bundle-agent-notebook.mjs leaves no diff, both copies cmp-identical, 5,904,422 B max (<6,000,000), all code cells ast.parse-clean; embed.py check --build passes (generated notebooks current).
Pass counts (raw, local):
- noCompanyNames 11/11
- frontend c27xPdf + req779ValueScoreBox 9/9
- frontend UI start.ui + c32AllRunsValueOnce 21/21
- app_shell web genieFirstLoad + saveHints 7/7
- python w68_req237 + p59 + p57 11/11; req175_names 38/38
- backend runAgain + s01RunAgain + noCompanyNames 22/22
- full backend node --test backend/test/*.test.js (596 files): 4757 tests, 4748 pass, 6 fail, 3 skipped
Failures, all also red on origin/dev (same files run in a dev worktree): personReads (b) must-keep 403; implementTableReads "checks only the chosen use cases' tables"; inspireInstallerPython; launchStalled catalog-list budget; c92MissingTable500 "skips a chosen table the App cannot read"; "strategy or use case file the App cannot read refuses the run (REQ-418)". Not investigated further.
Not run locally: full frontend UI suite and installer python tests (coordinator CI on serverless). No live walk (not asked).
Assets created: none. Temporary dev worktree removed.
DONE c707eb7af4d7281541e6e1dc4ba533f6a6e34f64
