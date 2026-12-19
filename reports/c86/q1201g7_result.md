REQ-1201 DUPLICATE scratch/c98_q1201g7 18c9caed5 duplicate of REQ-1116 (and REQ-1200, already recorded as its duplicate). The ABAC source gate needing READ METADATA was fixed by 0f84dce40 (ancestor of origin/dev 18c9caed5): app/scripts/grant_walk_identity.py APP_READ = USE CATALOG, USE SCHEMA, SELECT, READ METADATA, pinned by app/agent/tests/unit/grant_walk_identity_test.py. Same conclusion as the earlier builder (origin/scratch/c98_q1201). No new code.
Proof: serverless py run 191386443910767 on my-aws at sha 18c9caed50b2cf9eca89632988f1c5c73b2d87a4, grant_walk_identity_test.py: 5 passed, run TERMINATED SUCCESS.
Not walked (REQ-AUD-16: the walk is the last step on the final build). Created nothing to delete (D-33): no App, job, alert, dashboard or Genie space.
DONE 18c9caed5
