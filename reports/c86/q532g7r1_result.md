REQ-532 FIXED b27a6ed39 origin/dev already satisfies the row: server money_words (1c4122323) gates could_save by kind and sign; UI moneyLabel (impact.js) used by Records.jsx, Runs.jsx, Dashboard.jsx; record story ed5aa5527; fail-first tests 41459e505 (u14b_direction_aware_compared_test.py) and 7f94933fb (story.test.mjs). No money-label file changed between 11d51e68a (earlier PASS, run 599948181771257 on my-adp, 6 passed) and dev b27a6ed39. No code change on this branch.
REQ-532 NOT-WALKABLE a gain-kind record, Dashboard save tile and Runs column exist only in a generated MVP app (discovery + MVP build); q532r1 walked the hub only. Proof is the serverless py run below (node suites held under D-G13-14).
REQ-532 SERVERLESS-RUN submitted: py suite, --files u14b_direction_aware_compared_test.py, sha b27a6ed395526c2791a7179cc053d30f7a29f98e, my-adp, run 283182499918302
Created: nothing (no App, job, alert, dashboard or Genie space), so nothing to delete under D-33.
REQ-532 PASS b27a6ed39 serverless py run 283182499918302 on my-adp (inspire-ci py 1/1, u14b_direction_aware_compared_test.py) TERMINATED:SUCCESS, confirmed with databricks jobs get-run. No code change on this branch.
Created: nothing, so nothing to delete under D-33.
DONE 368a0a2bc
