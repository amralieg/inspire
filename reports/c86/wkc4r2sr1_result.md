## wkc4r2s (continuation, branch scratch/c98_wkc4r2s, my-uae)
INSTALL PASS build v1.6.2-rc.9 on scratch App inspire-c98-wkc4r2 (installer run 268912293812889 SUCCESS, App RUNNING, deployed 2026-12-18T04:54Z), no watched-SP run active.
Fixture: schema c98_wkc4r2_fx (3 tables) in the walk catalog; second identity SP c98-wkc4r2-user2 has SELECT on readable_orders/readable_customers only; owner identity = walk SP, granted USE SCHEMA+SELECT on the fixture schema. Second-identity secret in scratch scope c98_wkc4r2_u2 (owned cleanup).
Owner discovery walk submitted: journey.mjs --phase start run 176112179625869 (my-uae).
## wkc4r2sr1 (continuation, branch scratch/c98_wkc4r2sr1, my-uae)
Run 176112179625869 (and its retry task) FAILED at W03_data: walk identity (inspire_test_nonadmin) cannot read the fixture tables. Root cause (fixture, not product): the schema grant had gone to the other service principal inspire-walk-uae2, while the walk job runs as inspire_test_nonadmin. Fixed by GRANT USE SCHEMA, SELECT on the fixture schema to the walk identity. Second identity c98-wkc4r2-user2 unchanged (SELECT on readable_orders and readable_customers only).
Owner discovery walk resubmitted: journey.mjs --phase start run 1058402034523272 (my-uae), results /Workspace/Users/amr.ali@databricks.com/walks/wkc4r2sr1_20261218T133156Z
WAITING 1058402034523272 my-uae read journey results for the session id, then run walk593a/REQ-178/REQ-518 as the second identity (patched walk_job copy using scope c98_wkc4r2_u2)
