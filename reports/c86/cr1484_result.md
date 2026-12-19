REQ-1484 ALREADY-ON-DEV 69a66e7d8 app/agent/tests/unit/a07_run_plan_test.py: 16 passed at origin/dev ce44a11c6 (local); serverless my-aws run 453660124342750 TERMINATED SUCCESS, 23 passed (a07_run_plan_test.py + c33_match_stage_test.py) at 69a66e7d8.
REQ-1484 ON-DEV: fix 69a66e7d8 is an ancestor of origin/dev ce44a11c6 (merged via mtr148). Root cause: the agent validator inspire_run_plan_problems applied the Discover rules (one-word domain, at least one table) to Match plans; the backend validator already allowed a typed business name and no tables. Fixed for Match, Discover keeps both rules.
Fail-first check: with 69a66e7d8 reverted (tests kept) test_match_plan_with_a_typed_business_name_and_no_tables_is_usable FAILS (1 failed, 15 passed); on dev it passes. Must-keep: test_discover_plan_still_needs_one_word_domain_and_a_table passes both ways.
Closing grep: "domain must be one word" exists only in inspire_lib.py (validator, in both copies) and the test docstring.
No code change in this branch, so no notebook regeneration or UI build. Not walked: needs only the unit proof. Created assets: none.
Lines: +0 -0 src, +0 -0 tests.
DONE bc8c625a4
