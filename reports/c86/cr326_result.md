REQ-326 ALREADY-ON-DEV d366d3128 (Genie busy-round retry, REST/SQL/App deploy busy retry; fail-first tests 8409a66a4) tests: app/agent/tests/unit/rc2_busy_retry_test.py + app/agent/tests/unit/w68b_req326_sql_deploy_busy_test.py, 23 passed on origin/dev 6e18ce464 (tests load the notebook copy)
REQ-326 ON-DEV: must-fail proven by mutation: replacing the busy-round exemption (round_no -= 1) with pass in the notebook makes 2 tests fail (busy-genie-keeps-failing, busy-answer-in-last-round), 18 pass; restored, 20/20 and 23/23 green. Sites: Genie round (_implement_genie_loop), REST (_implement_api), SQL (_implement_sql_retried), model call (_implement_llm_object); denial/quota never retried (must-keep cases pass).
NOT-WALKED: no live proof run (live generation jobs are on hold, L-gen).
No app commit; no app change, so no notebook regeneration needed.
DONE 7e83d460b
