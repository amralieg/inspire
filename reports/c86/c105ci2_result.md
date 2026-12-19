# c105ci2 (REQ-1472): dev CI python unit 2/10, 6/10, 9/10
Root cause 1: merge9 (043defcd0) widened _GENIE_ALLOWED_ALT_RE to accept "or empty/none/blank/off", so "0 to 1, or empty" was read as the range "0 to 1" and no longer refused (REQ-251, REQ-512f tests). Fix: "or empty" lifts only a one-sided bound; auto/automatic unchanged. Closing grep: _GENIE_ALLOWED_ALT_RE has one use site, in normalize_genie_fill_widgets.
Root cause 2: app_shell.b64 and the notebook pins were stale versus the web sources; regenerated with embed.py write, gen_notebooks.py write, bundle-agent-notebook.mjs (cmp of both notebook copies is clean).
FIXED test_rc3_w1_w2_must_keep_a_genie_numeric_widget_with_an_unreadable_range_is_still_sent_back 0eb1b9e10 root cause 1 (python unit 6/10; existing test is the fail-first guard, passes locally now)
FIXED test_other_widgets_still_refuse_an_empty_default_and_an_unknown_range_form 0eb1b9e10 root cause 1 (python unit 9/10; passes locally; p73 "or empty" test still passes)
FIXED test_the_notebook_embeds_this_exact_shell_and_the_gate_names_any_drift 0eb1b9e10 root cause 2 (python unit 2/10; passes locally)
FIXED test_the_words_travel_inside_shell_sql_so_the_embed_gate_names_their_drift 0eb1b9e10 root cause 2 (same embed drift; not run locally, same embed check now passes)
NOT FIXED, not in CI failure list: test_the_run_s_own_settings_without_the_repeat_build_the_page and test_a_renamed_column_is_fixed_once_by_the_model_and_the_fix_is_kept fail only in my local venv (no sqlglot installed); the CI jobs passed them.
No test edited. No App, job, alert or dashboard created. Dev head moved since the failing run; coordinator should confirm on the next CI run.
DONE 0eb1b9e10
