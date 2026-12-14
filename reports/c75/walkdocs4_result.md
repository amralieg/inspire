Build: v1.6.2 from dev 82d019cfd, scratch App inspire-c76-walkdocs3 on my-gcp (asset index-CJWa6a3o.js served at both viewports), walk script commit a329719f1d plus the Deferred-tab edit below. Walk identity is the walk service principal (inspire_walk scope).
Fixes: (1) 202 + launch_id followed via GET /api/run/launch/:id (verified: 202 then 200, laptop also saw 202 then 200 on the poll); (2) runplans/launch plans share one session id; (3) GRANT USE CATALOG/USE SCHEMA/SELECT on scratch catalog to the App SP (source tables) and the walk SP, CAN_MANAGE on the App to the walk SP (demo-data needs it); (4) demo form: goto #/generate-data and wait for fields; Runs checks use the runs page and its Deferred tab.
R04c_match_start desktop PASS runs 772922825533446: POST match/start 202 -> launch poll 200 -> run shows on Runs; 26 s, 0 console errors, 0 4xx/5xx; shot shots/R04c_match_start_desktop.png
R04c_match_start laptop PASS run 957693038521201: same clicks, 21 s, 0 errors.
R04e_plan_start desktop PASS run 855224708441773 (first walk, after the SP grant): plan/start 202 -> poll 200, run 1 running, 16 s, 0 errors.
R04e_plan_start laptop PASS run 31225003089184: 202 -> 200, 18 s, 0 errors.
R04d_runplans_launch_start desktop PASS run 817574080925134: launch 202 -> 200 (one session id), Active shows plan A, Deferred tab shows plan B, runplans/start 202 -> 200, 66 s, 0 errors.
R04d_runplans_launch_start laptop PASS run 1011190942107003: same, 59 s, 0 errors.
R04f_demo_data_start desktop FAIL run 817574080925134: form filled and submitted, POST /api/demo-data/start 200 in 5 s, Monitor opens ("Your run is waiting to start"); one 403 GET /api/run/810618257896222 (console error) right after. Possible product defect (a fresh run read by the user identity); not fixed (non-goal).
R04f_demo_data_start laptop FAIL run 1011190942107003: POST 200 in 4 s, Monitor opens; one 403 GET /api/run/105763641721756.
R04g_implement_submit desktop+laptop BLOCKED: no finished session on the scratch App (all match/plan runs are failed or running); not run.
Earlier first-pass runs (before the grants and runs-page fix) FAILed on harness waits and 403s from missing grants; not counted.
Not worked on: implement/submit, a root cause for the demo-run 403, running walks on my-uae or my-aws, product code.
BLOCKED implement/submit needs a finished session; demo-data/start FAIL on 403 GET /api/run/<id> (product question for coordinator)
