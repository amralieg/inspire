h271 (continues wb19r2). Base origin/dev 32288d39c.
Root cause: rule R149 in app/agent/rules/inspire-ai-rules.csv named FAMILY_F_SHORTFALL_GUIDANCE in where_enforced; d69d8c8f3 moved that text into the kinds.json asset, so v130_outputs_test::test_v130_rules_name_code_that_exists failed. Fix: R149 now names only TECHNIQUE_IMPLEMENTATION_GUIDANCE. Closing grep: the symbol remains only in v198_notebook_assets_out_test.py (asserts it is out of the notebook).
Fail-first: the decided v130 test fails on origin/dev (R149 FAMILY_F_SHORTFALL_GUIDANCE) and passes on this branch (29 passed). No test edited.
Other wb19r2 product failures re-checked on this branch locally: v166_names_bound_once, reports_catalog_literal, v230_app_publish_honesty (13 passed), rc3_build_warnings pass; they were already fixed on dev.
Sandbox-only failures (loopback sockets, no python3.13, 'tests' import path) are infrastructure, not product.
