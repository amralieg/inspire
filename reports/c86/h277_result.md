h277 (continues wb19r2). Base origin/dev c873f7c8a.
Root cause: rule R149 in app/agent/rules/inspire-ai-rules.csv listed FAMILY_F_SHORTFALL_GUIDANCE as where it is enforced; the size cut d69d8c8f3 moved that text out of the notebook (decided test v198 asserts the name is absent), so v130_outputs_test::test_v130_rules_name_code_that_exists failed. Fix: drop the stale name from R149 where_enforced (TECHNIQUE_IMPLEMENTATION_GUIDANCE stays). Closing grep: the name now appears only in tests/unit/v198_notebook_assets_out_test.py (the absence assertion).
Fail-first: the existing test v130_outputs_test::test_v130_rules_name_code_that_exists failed before (AssertionError R149 FAMILY_F_SHORTFALL_GUIDANCE) and passes after.
Other wb19r2 failures re-read on this head (local, 3 files): v166_names_bound_once_test passes (duplicates removed by q277g7r2 on dev); v230_app_publish_honesty_test and rc3_build_warnings_test pass; reports_catalog_literal_test passes. One local failure, v230 test_the_run_s_own_settings_without_the_repeat_build_the_page, is ModuleNotFoundError sqlglot in my local venv (environment, not product).
Pre-push: noCompanyNames 11 pass; notebook cmp identical; bundle script leaves no diff.
Not done: no full serverless py suite run (node hold does not apply, but a full run is the coordinator's); sandbox-loopback failures (v229, v220, v230_genie_output_cap, v295, req753_754) remain infrastructure and need a runner that allows loopback sockets.
REQ-277 FIXED d69eee3a9 NOT-WALKABLE (rules CSV and unit test, no UI row); fix proven by the passing test above. FIXED pending coordinator full-suite run.
D-33: no App, job, alert, dashboard or Genie space created.
DONE d69eee3a9
