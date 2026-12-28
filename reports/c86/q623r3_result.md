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
WAITING 675642982928164 my-aws read results.json in the q623r2_20261219T062010Z folder; PASS/FAIL REQ-623 rows (both viewports, 403 must be gone), commit each row, then D-33 cleanup, then DONE
q623r3: run 675642982928164 (my-aws) FAIL at both viewports: REQ-623 row content not reached; walker clicked a run row and got 403 GET /api/run/300027357154066 "App SP 065091fb... lacks View/Manage Run on job 523891601056201" (environment grant, not product; click timed out after the 403).
Fix (environment, no product change): granted App SP CAN_MANAGE_RUN on job 523891601056201 (my-aws).
Resubmitted walkc104w55x.mjs on my-aws as run 432896001783536, results /Workspace/Users/amr.ali@databricks.com/c98q623walks/q623r3_20261219T063034Z.
Walk may hit other jobs' runs the SP cannot read; if 403 repeats on a different job, record FAIL (walker/env: walker should pick a run of a job the App owns).
D-33 cleanup still owed: App inspire-c98-q623, folders c98q623, c98q623walks and /Workspace/Shared/inspire-c98-q623, installer job and runs, schema c98_q623_inst, walk job runs.
Lines added/removed: src 0/0, tests 0/0.
WAITING 432896001783536 my-aws read results.json in the q623r3_20261219T063034Z folder; PASS/FAIL REQ-623 rows (both viewports, no 403), commit each row, then D-33 cleanup, then DONE
