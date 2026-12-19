# wb74: live-walk proof for REQ-293 REQ-317 REQ-321 REQ-326 REQ-327
No App was installed and no walk was run (nothing created, D-33 has nothing to delete). Reason per row below; the live checks for 293 and 327 need a full discovery plus MVP build (hours, over the 5 min run limit), and 317, 321 and 326 have no UI surface. Unit evidence re-run by me on origin/dev 484920d7a (venv from app/agent/requirements.txt, my-aws not used): p89_money_peers + rc2_busy_retry + rc2_date_filter_scope = 49 passed; w68b_req326_sql_deploy_busy = 3 passed.
REQ-293 NOT-WALKABLE 484920d7a none none acceptance is a money vibe rebuild of a published peer-comparison MVP-C use case (needs install + full build); unit proof p89_money_peers_test.py passes on dev; row stays OPEN for a live walk
REQ-317 NOT-WALKABLE 484920d7a none none test-only row, no UI; proof is the builder q317n full-suite batches (735 passed, 0 failed; not re-run by me)
REQ-321 NOT-WALKABLE 484920d7a none none test-suite row, no UI; fix 606961a44 sits on scratch/c98_q321 (not on dev), builder reports 4 suites green (not re-run by me)
REQ-326 NOT-WALKABLE 484920d7a none none a Databricks 429/503 cannot be induced from the UI; rc2_busy_retry_test.py + w68b_req326_sql_deploy_busy_test.py pass on dev (landed d366d3128, 8409a66a4); ledger row still reads OPEN
REQ-327 NOT-WALKABLE 484920d7a none none acceptance is a forecast MVP build with a date filter (full build); rc2_date_filter_scope_test.py passes on dev (10 tests incl. NULL-sum scope is a note)
No row is PASS: none had a live walk. Not worked: installing the build, any App/Genie walk.
DONE 484920d7a
