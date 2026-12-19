REQ-532 FIXED 11d51e68a origin/dev already satisfies the row (same finding as q532, q532n, q532r1): server money_words (1c4122323) gates could_save by kind and sign; UI moneyLabel (impact.js) used by Records.jsx, Runs.jsx, Dashboard.jsx; record story ed5aa5527; fail-first tests 41459e505 (u14b_direction_aware_compared_test.py) and 7f94933fb (story.test.mjs). No code change on this branch.
REQ-532 NOT-WALKABLE a gain-kind record, Dashboard save tile and Runs column exist only in a generated MVP app (needs discovery + MVP build); q532r1 walked the hub only. Proof is the serverless test run below.
REQ-532 SERVERLESS-RUN submitted: py suite, --files u14b_direction_aware_compared_test.py, sha 11d51e68ad54dd5a1022a42cc67d80acfdfc00e9, my-adp, run 599948181771257
Created: nothing (no App, job, alert, dashboard or Genie space), so nothing to delete under D-33.
REQ-532 PASS serverless py run 599948181771257 on my-adp at sha 11d51e68a: u14b_direction_aware_compared_test.py 6 passed (incl. test_a_run_on_a_gains_money_rule_does_not_say_it_could_save_the_amount), TERMINATED:SUCCESS. No code change on this branch.
DONE 0259ae47c
