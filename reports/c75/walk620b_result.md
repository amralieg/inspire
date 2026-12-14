# walk620b (REQ-620) result
Review run 249243612277132 (my-gcp) ended INTERNAL_ERROR / FAILED. Quoted error: "Task walk failed with message: Workload failed, see run output for details." Both task runs (250062556563761, 167739975939428): "SystemExit: walk journey.mjs red rc=1" (the journey walk had a red row, not an infrastructure fault).
Preflight: no running job was created by the App service principal (8cb9f09a...); App inspire-c76-walk620 RUNNING at https://inspire-c76-walk620-8259555029405006.gcp.databricksapps.com.
Docs walk submitted: journey_docs.mjs --session 1797286736159803643 (desktop 1440x900 writes, then laptop 1280x800 read-only), serverless run 761670170990048, results folder /Workspace/Users/amr.ali@databricks.com/walks/walk620b_docs_20261214T230552Z.
R01 BLOCKED run 761670170990048 still running after 5 min; PPTX row result pending
R02 BLOCKED run 761670170990048 still running; infographic row pending
R03 BLOCKED run 761670170990048 still running; PDF row pending
R04 BLOCKED run 761670170990048 still running; Excel row pending
WAITING 761670170990048 coordinator: when TERMINATED, databricks workspace export-dir the results folder, read results.json rows D02/D03/D04 (list + downloads) and M01 laptop, then fill R01-R04
