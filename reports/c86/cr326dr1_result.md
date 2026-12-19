REQ-326 ON-DEV PASS: busy/rate-limit retry (Genie round, REST, SQL, model call) is on dev since d366d3128; fail-first tests 8409a66a4. Re-verified on origin/dev 6e18ce464: rc2_busy_retry_test.py + w68b_req326_sql_deploy_busy_test.py 23 passed; noCompanyNames 11 passed. Must-fail by mutation shown in cr326_result.md (c1211ee74). No app change, no notebook regeneration.
NOT-WALKED: live generation jobs on hold (L-gen).
DONE 608cc46a1
