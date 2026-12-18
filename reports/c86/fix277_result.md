REQ-277 notebook size: before 5,905,069 bytes, after 5,869,681 (35,388 cut, margin needs under 5,900,000; 30,319 under). inspire_lib.py 4,732,109 -> 4723492 bytes (see git diff). Behaviour unchanged: only comments, blank lines and one dead method removed.
CUT 79 whole-line banner (# ====) and "=== MODIFIED/NEW ===" marker comments, 4 "(MODIFIED/NEW ...)" suffixes (tokenize-based, strings untouched).
CUT indented changelog headers (START/END/REMOVED/NEW/Modified/Added/MODIFICATIONS) and double blank lines outside strings.
CUT _has_value_fields (zero callers: git grep -w outside generated ipynb and lib copies returns nothing; no getattr on "_has_" names).
NOT cut: functions referenced only by tests (run_worker_judge, smoke_render_all_prompts etc.), since deleting would break decided tests.
REGEN embed.py write, embed.py write --notebook, gen_notebooks.py write, bundle-agent-notebook.mjs; both notebook copies cmp-identical; code cells ast.parse; bundle leaves no diff.
TESTS noCompanyNames 11 pass; pytest v198_notebook_assets_out_test + v169_one_redaction_test + v220_build_honesty_test: 105 passed. Not run: full suite (coordinator CI on serverless). No App, job or workspace asset created, nothing to delete.
DONE 8d5da0bde
