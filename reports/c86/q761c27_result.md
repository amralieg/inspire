# q761c27 result
REQ-761-c27 FIXED scratch/c98_q761c27 80d3f5d9ddbe21dba229e78bda7ed55b540f0118 app/scripts/serverless_ci.py gained --classic-node-type/--classic-max-workers: one ephemeral runs/submit job cluster (ends with its run), autoscale 1..CLASSIC_MAX_WORKERS=8 (cap in the CI script); default stays serverless. Earlier landed pieces: 2b3b08c8c (submit_walk.py), f75a7fd09 (test host). Fail-first: test_serverless_ci.py 2 failed/21 passed before, 23 passed after.
REQ-761-c27 NOT-WALKABLE CI-script change, no UI; the passing tests on the branch are the proof. No App, job, alert, dashboard or Genie space created (D-33: nothing to delete).
DONE 80d3f5d9ddbe21dba229e78bda7ed55b540f0118
