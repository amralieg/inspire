# q333g7r1 result (continues q333g7) (REQ-333, branch scratch/c98_q333g7 from origin/dev 0c118ff2a)
Earlier attempts read: scratch/c98_q333 (comment cuts, redundant, not merged) and scratch/c98_q333n (DONE c25d8c4f6: no code change, v198 11 passed, full python suite not proven).
On dev: the red the row traced to (v198 notebook size margin) was fixed by REQ-277 (52850d0e3, 8d5da0bde). No code change on this branch.
REQ-333 NOT-WALKABLE test-suite row, no UI behaviour. Proof: one full python-suite run (serverless, my-aws) on dev head 0c118ff2ace99510603f7b2ce829a4500a86e9fb, run id 894126879532102.
No App, job, alert, dashboard or Genie space created by this session (D-33: nothing to delete).
Run 894126879532102 (py 1/1, my-aws) ended INTERNAL_ERROR:TIMEDOUT after 3059s of execution at the 3000s timeout: infrastructure (single shard too slow), not a product failure. No test output to fix.
Resubmitted once on my-aws as 4 shards (python suite may run on my-adp or my-aws only, my-adp is closed to new runs, so my-aws), same sha 0c118ff2ace99510603f7b2ce829a4500a86e9fb: 1/4=427194831171287, 2/4=1074345732959581, 3/4=479085186812504, 4/4=440813219186519.
REQ-333 NOT-WALKABLE test-suite row; DONE needs all four runs at failed count 0.
WAITING 427194831171287 my-aws read all four shard runs (427194831171287, 1074345732959581, 479085186812504, 440813219186519) with databricks jobs get-run-output --profile my-aws; if all four show 0 failed write DONE <sha> with the four ids, else list each failing file and fix it
