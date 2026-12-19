# q333g7 result (REQ-333, branch scratch/c98_q333g7 from origin/dev 0c118ff2a)
Earlier attempts read: scratch/c98_q333 (comment cuts, redundant, not merged) and scratch/c98_q333n (DONE c25d8c4f6: no code change, v198 11 passed, full python suite not proven).
On dev: the red the row traced to (v198 notebook size margin) was fixed by REQ-277 (52850d0e3, 8d5da0bde). No code change on this branch.
REQ-333 NOT-WALKABLE test-suite row, no UI behaviour. Proof: one full python-suite run (serverless, my-aws) on dev head 0c118ff2ace99510603f7b2ce829a4500a86e9fb, run id 894126879532102.
No App, job, alert, dashboard or Genie space created by this session (D-33: nothing to delete).
WAITING 894126879532102 my-aws read the run result (databricks runs get-output on my-aws); if failed count is 0 write DONE <sha> with the run id, else list each failing file and fix it
