R01 PASS regenerated embed (embed.py write + write --notebook + gen_notebooks write + bundle-agent-notebook.mjs); embed.py check passes, notebook copies cmp identical, cells ast.parse, commit b44928e72 on fix/c92_fix1394b (merged with origin/dev 7bcbff8f1)
R02 PASS local pytest green: v141_app_shell_test (python_3of16 failure: test_the_notebook_embeds_this_exact_shell_and_the_gate_names_any_drift), v173_dashboard_previous_run_test (python_16of16 failure: test_the_words_travel_inside_shell_sql_so_the_embed_gate_names_their_drift), embed_check_regen_hint, req540, v142, v164, registry_constants, v144, rc2_fix_assets, rc14, v120, v162, v150, v169, v178, v180, v193, v198
R03 BLOCKED python_4of16 failing test name not in CI logs (only "1 failed, 1108 passed"); not found among 18 embed-related files, all pass post-regen. Coordinator: confirm on serverless CI.
No apps/jobs created. Over time budget (1200s).
BLOCKED python_4of16 test name unknown; regen pushed, needs serverless CI confirm
