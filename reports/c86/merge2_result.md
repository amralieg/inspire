# merge2 result (REQ-1454, REQ-1458)
Merged into scratch/c98_merge2 from origin/dev e098fb28f, --no-ff, reports stripped, in order, all clean (no conflicts), using the SHAs named in the brief (the branch tips have since moved on: genie1fix 2c7770898, ft16 68bd03366, ft10 958abefad, ft14 0ba891e1c; each brief SHA is an ancestor of its tip):
- c98_genie1fix 8d4f2ec88, c98_ft16 2b3b08c8c, c98_ft10 587a0179e, c98_ft14 2b15877ff
- c98_merge1 skipped: branch exists but has no result file and no DONE (no reports/c86/merge1_result.md on it).
Checks (all on the merge tip, pushed):
- gen_notebooks.py write, bundle-agent-notebook.mjs, embed.py check --build: no diff, "generated notebooks current", "app_shell.b64 and the notebook pins match the repo". PASS
- both dbx_inspire_ai_agent.ipynb copies cmp-identical, 5905137 B each (< 6,000,000); both code cells ast.parse clean. PASS
- v130_genie_run_controls/value/widgets tests: 190 passed, 0 failed. On origin/dev: 189 passed, 1 failed (v130_genie_value_test::test_round_36_a_condition_is_counted_with_count_if_which_gives_0_where_a_sum_gives_null), red on dev, green on the merge. PASS
- tests/test_c98_outcome.py + app/scripts/live_walk/test/test_submit_walk.py (touched by ft16): 17 passed, 0 failed. PASS
- leak gates: noCompanyNames.test.js 11 pass 0 fail; ledger_leak_gate_test + rc2_fix_candidate_leak_test + embed_check_regen_hint_test 39 passed. PASS
- full backend node --test backend/test/*.test.js (595 files): NOT FINISHED in the time budget (local run still going after 300s, over the 5 min cap). Interim: 2873 passes, 5 failures so far, NOT yet compared with origin/dev, so unknown whether they are from the merge:
  1. "(b) must keep: a person who did not launch an unknown session still gets 403 ..."
  2. "Swagger UI is the pinned 5.18.2 release with its license ..."
  3. "a Databricks AI notebook run checks only the chosen use cases' tables ... (must-exclude)"
  4. "the backend reads agent JSON only through parseExactJson ..."
  5. "the installer, its install steps and the release script pass their Python tests" (114 s; needs pytest, not installed in this env, likely environmental)
Env notes: pytest/numpy/pandas were missing locally; numpy/pandas/scikit-learn installed from the pip proxy to a scratch dir; without them 33 genie tests fail on both dev and merge. The coordinator should run the full backend suite and the same 5 on origin/dev on serverless CI.
No Apps, jobs, alerts, dashboards or Genie spaces were created. No live walk was required for this merge task.
WAITING local-backend-suite rerun backend node tests on serverless CI for scratch/c98_merge2 and diff the 5 reds against origin/dev
