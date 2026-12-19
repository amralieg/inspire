# g1484 (REQ-1484, High): Walk run stops, run plan rejected

Producer: app/backend/lib/matchRoutes.js (/api/inspire/match/start) writes a Match plan with domain = the typed business name and core_tables [].
The backend validator (app/backend/lib/runPlans.js validatePlan) already allows both for run_type Match; the agent validator (inspire_run_plan_problems in app/agent/agent/inspire_lib.py) did not mirror it.
Evidence: my-uae task run 131064992106318 (job run 844223435796026) and my-gcp task run 1106022455045363 (job run 280143877853892), both ValueError "The run plan match-<session> cannot be used: domain must be one word; core_tables must be a list of unique catalog.schema.table names (at least one)". Both read with get-run-output only.

Class A, domain "Walk Retail" (several words) rejected: root cause agent validator applied the one-word Discover rule to Match. Fix 69a66e7d8: for Match, domain must be a non-empty string (the user's typed name wins); Discover keeps one word. Test: app/agent/tests/unit/a07_run_plan_test.py::test_match_plan_with_a_typed_business_name_and_no_tables_is_usable (fails on dev, passes after); Discover guard kept by test_discover_plan_still_needs_one_word_domain_and_a_table. Run: WAITING 453660124342750 my-aws.
Class B, core_tables [] rejected: same root cause and fix (a Match run has no tables; minimum 0 for Match, 1 for Discover), same tests and run.
Closing grep: the message "domain must be one word" exists only in inspire_lib.py (validator) and its embedded notebook copies, all regenerated (embed, gen_notebooks, bundle; cmp of both dbx_inspire_ai_agent.ipynb copies OK). Local: a07_run_plan_test.py 16 passed; noCompanyNames 11 pass.
Lines: +52 -16 incl. regenerated copies (src ~+9, tests +17).
Created assets: none (no App, job, alert, dashboard or Genie space; one serverless CI run only).

FIXED 69a66e7d8 + WAITING 453660124342750 my-aws check run TERMINATED SUCCESS for a07_run_plan_test.py and c33_match_stage_test.py, then report DONE
