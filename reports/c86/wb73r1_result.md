# wb73 result (interim)
Dev SHA under test: 484920d7af817003c4664b3a83148d70136c3418. Build: dry-run v1.6.2-rc.7, scratch App inspire-c98-wb73 on my-uae (catalog inspire_walk_uae2, schema c98_wb73_inst).
Installer run 74891155331635 (my-uae) in progress. Python suite on dev SHA, my-aws shards 1-4 of 4: runs 777453424652122, 522115237409499, 601143524056828, 868349458610181 (for REQ-271, REQ-277).
REQ-261 node suites: serverless node CI is on hold; proof is the GitHub CI run on origin/dev head (run 50483148894, queued at 11:43Z), to be read next.
Rows not yet decided: REQ-261 REQ-263 REQ-271 REQ-277 REQ-290.
wb73r1: installer 74891155331635 SUCCESS (my-uae); App inspire-c98-wb73 RUNNING, build v1.6.2-rc.7 from dev 484920d7a.
Smoke walk (1440x900 and 1280x800) submitted: run 786885217749218 on my-uae, results /Workspace/Users/amr.ali@databricks.com/walks/wb73r1_20261219T121417Z.
Py shards 777453424652122 522115237409499 601143524056828 868349458610181 on my-aws still RUNNING at 12:17Z (REQ-271, REQ-277). GitHub CI run 50483148894 for REQ-261 not yet read.
Rows not yet decided: REQ-261 REQ-263 REQ-271 REQ-277 REQ-290. Cleanup (App inspire-c98-wb73, schema c98_wb73_inst, folder c98wb73) still pending (D-33).
WAITING 786885217749218 my-uae when it ends, export the results folder and read results.json (asset hash vs build, console errors, 4xx/5xx); then read the 4 py shards on my-aws for REQ-271 and REQ-277 and GitHub CI run 50483148894 for REQ-261; write per-row lines; then delete App inspire-c98-wb73, schema c98_wb73_inst and folder c98wb73
