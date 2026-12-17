# mergeA result (REQ-1454, REQ-1456, REQ-1458)
Merged with --no-ff, reports/ stripped, generated notebooks taken "ours" then regenerated (embed write, gen_notebooks write, bundle script; check modes pass; both copies cmp-identical, largest 5,899,535 B, 0 bad code cells): origin/scratch/c98_merge2 (1b18366ac), origin/scratch/c98_devgreen2 (588a260d2). b47e9f603 is already in origin/dev (base ba73e79be); no hunk of it is added by this branch.

Suite (tip 588a260d2 vs origin/dev ba73e79be), local, pytest in a venv with psycopg and sqlglot added:
- installer pytest: tip 369 pass, 2 skip; dev 369 pass, 2 skip
- v130 genie + v218 mvp_gates + v218 pareto + v166 (run together): tip 5 failed, 370 passed, 14 skipped; dev 6 failed, 369 passed, 14 skipped
  - failures on both: v130_genie_value round_36 sparse matrix, round_42, round_45, round_47, v166_run_facts lakebase test
  - dev only (fixed by tip): v130_genie_value round_36 count_if
  - tip-only failures: none
  - not root-caused: the 5 shared failures are red on dev too (cause not investigated)
- v218 mvp_gates alone: 5 failed, 14 passed on both sides (the combined run above shows its failures hidden by the truncated listing; not itemised)
- test_c98_outcome.py: 14 pass both. test_submit_walk.py: tip 3 pass, dev 1 pass.
- noCompanyNames: tip 11/11 pass.
- FULL backend suite (node --test backend/test/*.test.js, 596 files): NOT FINISHED on either side. Both outputs stopped growing at 15:27 (about 67 KB each, runs still alive when I stopped waiting). No pass/fail totals exist, so no tip-vs-dev comparison for it.

Not done: pre-push cmp/bundle checks were run at each merge (pass); npm run build in app/frontend not run (no UI change).
No Apps, jobs, alerts, dashboards or Genie spaces created.
BLOCKED full backend suite did not finish within the 3600s budget (tip 588a260d2); needs a serverless or longer rerun
