# q623 result (REQ-623)
Branch scratch/c98_q623 from origin/dev f039e503e.
REQ-623 ON-DEV b7db56ee4, 38bd8d793 (xlsx), brand.js link for PDF/PPTX/infographic; earlier live PASS (Excel hyperlinks) in c104w55r5 on my-gcp (4c0168196). Local tests on this branch: c25AgentPdf, c25AgentPptx, c34InfogSpread 33/33 pass. No product change needed.
Install: dry-run v1.6.2-rc.9 from f039e503e (leak scan 0 hits), scratch App inspire-c98-q623 on my-aws, settings ~/rcset_q623.json.
D-33 cleanup list: App inspire-c98-q623, workspace folder c98q623, installer job and runs, walk jobs, schema c98_q623_inst.
Lines added/removed: src 0/0, tests 0/0.
Install: installer run 420033493260103 my-aws SUCCESS; App https://inspire-c98-q623-7474654331476930.aws.databricksapps.com RUNNING (dry-run v1.6.2-rc.9 from f039e503e).
Walk: walkc104w55x.mjs (Excel hyperlinks) submitted as serverless run 640031233064864 on my-aws; results folder /Workspace/Users/amr.ali@databricks.com/c98q623walks/q623_20261219T054543Z. Risk: fresh install may list no runs ("no run row") and the App SP may need CAN_MANAGE on the run output folder (c104w55r5 note).
D-33 also: workspace folder c98q623walks.
WAITING 640031233064864 my-aws read the walk results folder; PASS/FAIL the REQ-623 rows (both viewports), fix walker or grants if environment, then delete App inspire-c98-q623, folders c98q623 and c98q623walks, installer job, schema c98_q623_inst, and write DONE
