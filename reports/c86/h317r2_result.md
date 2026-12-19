# h317: REQ-317 (continues xreq317)
Step 1: origin/dev already satisfies the row: no code defect. xreq317 (60a32f9a6) re-verified the named files green on dev 3814bbfd0 in a fresh venv; q317n/q317s found the 45 failures were a venv without numpy, sqlglot, psycopg. Not re-fixing.
Step 3: NOT-WALKABLE (test-only row, no UI). Proof is a serverless py run of all eight named families (v142 v172 v130 v120 v207 v198 v161 v109) on dev c873f7c8a, my-aws, run 63504174340019 (submitted, not yet read).
Lines added/removed: src 0/0, tests 0/0.
Created: no App, job, alert, dashboard, Genie space or schema.
## h317r1(inherited)
Run 63504174340019 (my-aws, dev c873f7c8a, 8 families): attempt 1 ran 44m45s: 3396 passed, 1 skipped, 1 FAILED (v130 test_v130_rules_name_code_that_exists: R149 names FAMILY_F_SHORTFALL_GUIDANCE); attempt 2 (retry) TIMEDOUT. Product failure, not infrastructure.
Root cause: d69d8c8f3 (REQ-298) moved the technique guidance text into kinds.json and removed FAMILY_F_SHORTFALL_GUIDANCE from the source (v198 asserts it stays out), but rule R149 in app/agent/rules/inspire-ai-rules.csv still listed it in where_enforced.
Fix 912c59532: R149 where_enforced now names TECHNIQUE_IMPLEMENTATION_GUIDANCE and the v130 test only. Closing grep: git grep FAMILY_F_SHORTFALL_GUIDANCE outside tests = 0 hits (the v198 test keeps asserting its absence).
Fail-first test: existing v130_outputs_test::test_v130_rules_name_code_that_exists, 1 failed before, 1 passed after (local venv). noCompanyNames 11/11 pass; notebook cmp ok; bundle leaves no diff. Lines added/removed: src 1/1, tests 0/0.
Created: no App, job, alert, dashboard, Genie space or schema.
## h317r2
Run 743774953684652 (my-aws, branch commit 912c5953, task run 680050951630115, inspire-ci py 1/1, the v130 family): 29 passed in 44.70s, including test_v130_rules_name_code_that_exists, the one test that failed before the R149 fix. The other seven families had passed in h317r1's first attempt of run 63504174340019 (3396 passed, 1 skipped, only that 1 failed).
REQ-317 PASS 912c59532 R149 fix proven on serverless my-aws run 743774953684652 (29 passed in v130) plus run 63504174340019 attempt 1 (7 other families green); NOT-WALKABLE (test-only row, no UI).
Lines added/removed: src 0/0 this session (fix 1/1 in 912c59532), tests 0/0.
Created: no App, job, alert, dashboard, Genie space or schema.
DONE 1f8b97d81
