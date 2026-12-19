# q623 result (REQ-623)
Branch scratch/c98_q623 from origin/dev f039e503e.
REQ-623 ON-DEV b7db56ee4, 38bd8d793 (xlsx), brand.js link for PDF/PPTX/infographic; earlier live PASS (Excel hyperlinks) in c104w55r5 on my-gcp (4c0168196). Local tests on this branch: c25AgentPdf, c25AgentPptx, c34InfogSpread 33/33 pass. No product change needed.
Install: dry-run v1.6.2-rc.9 from f039e503e (leak scan 0 hits), scratch App inspire-c98-q623 on my-aws, settings ~/rcset_q623.json.
D-33 cleanup list: App inspire-c98-q623, workspace folder c98q623, installer job and runs, walk jobs, schema c98_q623_inst.
Lines added/removed: src 0/0, tests 0/0.
Install: installer run 420033493260103 my-aws SUCCESS; App https://inspire-c98-q623-7474654331476930.aws.databricksapps.com RUNNING (dry-run v1.6.2-rc.9 from f039e503e).
Walk: walkc104w55x.mjs (Excel hyperlinks) submitted as serverless run 640031233064864 on my-aws; results folder /Workspace/Users/amr.ali@databricks.com/c98q623walks/q623_20261219T054543Z. Risk: fresh install may list no runs ("no run row") and the App SP may need CAN_MANAGE on the run output folder (c104w55r5 note).
D-33 also: workspace folder c98q623walks.
q623r1: run 640031233064864 failed (walk red, rc=1, both tasks). Root cause read from results.json: REQ-623 content OK (downloaded workbook has 33 HYPERLINK formulas at both viewports); the only red was 403 POST /api/inspire/docs/save "The App cannot write into this run's Documents folder" (environment grant, not product).
Fix: granted App SP 065091fb-cf62-4051-8f01-851ec80eef8d CAN_MANAGE on /Workspace/Shared/inspire-c98-q623 and /Workspace/Users/amr.ali@databricks.com/c98q623walks (my-aws).
Resubmitted walkc104w55x.mjs on my-aws as run 104747017762517, results /Workspace/Users/amr.ali@databricks.com/c98q623walks/q623r1_20261219T060547Z.
If the 403 persists the run's Documents folder is elsewhere: grant CAN_MANAGE on its generation_path, or record FAIL (walker/env), do not change product code.
D-33 cleanup still owed: App inspire-c98-q623, folders c98q623, c98q623walks and /Workspace/Shared/inspire-c98-q623, installer job and runs, schema c98_q623_inst.
Lines added/removed: src 0/0, tests 0/0.
q623r2: run 104747017762517 (state INTERNAL_ERROR/FAILED because the walk exited rc=1) still red on 403 POST /api/inspire/docs/save at both viewports; REQ-623 content itself fine (18 HYPERLINK formulas in the downloaded workbook at 1440x900 and 1280x800, 50 run rows). Root cause: the run's generation_path is /Workspace/Users/<generation principal id>/inspire_output, not the folders granted in q623r1.
Fix (environment, no product change): granted App SP 065091fb-cf62-4051-8f01-851ec80eef8d CAN_MANAGE on that generation_path directory (my-aws, directory object 2399154715149568). One resubmit allowed by the brief.
Resubmitted walkc104w55x.mjs on my-aws as run 675642982928164, results /Workspace/Users/amr.ali@databricks.com/c98q623walks/q623r2_20261219T062010Z.
D-33 cleanup still owed: App inspire-c98-q623, folders c98q623, c98q623walks and /Workspace/Shared/inspire-c98-q623, installer job and runs, schema c98_q623_inst, walk job runs.
Lines added/removed: src 0/0, tests 0/0.
q623r3: run 675642982928164 (my-aws) FAIL at both viewports: REQ-623 row content not reached; walker clicked a run row and got 403 GET /api/run/300027357154066 "App SP 065091fb... lacks View/Manage Run on job 523891601056201" (environment grant, not product; click timed out after the 403).
Fix (environment, no product change): granted App SP CAN_MANAGE_RUN on job 523891601056201 (my-aws).
Resubmitted walkc104w55x.mjs on my-aws as run 432896001783536, results /Workspace/Users/amr.ali@databricks.com/c98q623walks/q623r3_20261219T063034Z.
Walk may hit other jobs' runs the SP cannot read; if 403 repeats on a different job, record FAIL (walker/env: walker should pick a run of a job the App owns).
D-33 cleanup still owed: App inspire-c98-q623, folders c98q623, c98q623walks and /Workspace/Shared/inspire-c98-q623, installer job and runs, schema c98_q623_inst, walk job runs.
Lines added/removed: src 0/0, tests 0/0.
q623r4: run 432896001783536 (my-aws) TERMINATED:SUCCESS rc=0, results /Workspace/Users/amr.ali@databricks.com/c98q623walks/q623r3_20261219T063034Z/results.json; no 403, console 0, bad responses 0 at both viewports.
REQ-623_desktop PASS 1440x900, App https://inspire-c98-q623-7474654331476930.aws.databricksapps.com/#/review/1797661332096665243, opened run review, generated Excel, downloaded workbook has 4 HYPERLINK formulas to the App (use-case ids AI073UC001, AI073UC002 link to #/review/<run>/<id>; run link), shot shots/REQ-623_desktop.png, run 432896001783536, code already on dev (no product change on this branch).
REQ-623_laptop PASS 1280x800, same App/run, same workbook check (4 HYPERLINK formulas to the App), shot shots/REQ-623_laptop.png, run 432896001783536.
Note: the walker's rels-target count is 0 because the links are HYPERLINK() cell formulas (counted as formulas=4), not relationship targets; PDF, PPTX and infographic links are not covered by this walk (Excel only).
D-33 cleanup (my-aws): deleted App inspire-c98-q623 (state DELETING, delete accepted), 3 walk jobs created by the App SP (498824267693004, 202024401310738, 663732612441210), folders c98q623, c98q623walks, /Workspace/Shared/inspire-c98-q623 (re-list shows none). Installer job and schema c98_q623_inst: none found (jobs list by name/creator, system.information_schema.schemata query returned no rows), nothing to delete. Nothing refused.
Lines added/removed: src 0/0, tests 0/0.
DONE 42076807a
q623r4s: origin/scratch/c98_q623r4 already holds DONE; rows and D-33 cleanup copied above, no new work, nothing created by this session.
DONE 42076807a
