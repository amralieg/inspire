# fixlaunch3ci (REQ-1245, REQ-1088)
Branch scratch/c84_fixlaunch3ci = origin/dev merged with efa0eae35 (scratch/c83_fixlaunch3), merge SHA 9d81a64a4. No code change by this builder.
Rerun of the INTERNAL_ERROR run 937624867932126 on my-gcp, targeted tasks (3 files max):
R-backend_1of4 WAITING 726173403789190 backend shard 1of4 (contains launchLedger.test.js)
R-w55Concurrency.ui WAITING 726173403789190 task ui_w55
R-qualityBar.ui WAITING 726173403789190 task ui_quality
Results: /Workspace/Users/amr.ali@databricks.com/inspire_ci/c84f3ci/results/9d81a64a4 (my-gcp): backend_1of4.log, uifile.log (ui tasks share the name uifile; check task output per task)
Created resources: none (submit-run only; no App, job, alert, dashboard or Genie space).
WAITING 726173403789190 read run state and the results dir; per-task PASS/FAIL; a FAIL that is not a platform error needs root cause (fix under 40 lines) else BLOCKED
