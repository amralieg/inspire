# g615 result (REQ-615)
Branch scratch/c98_g615 from origin/dev d28e84d1d. No code change: origin/dev already satisfies the row.

Evidence on origin/dev: 945e4fc52 and 218f9983e (Python ports scope_walk.py and offline_walk.py, pytest-driven), submit_walk.py runs any walk script as a serverless job (and, per REQ-761-c27, on a capped ephemeral classic cluster), and 4cdd33d9f (c104w55r2) walked rows 626 and 630 plus the setup-skip check as serverless jobs on my-gcp. I re-read two of those runs with the CLI: 448460780010663 SUCCESS, 149821853169744 SUCCESS. Run 989650302329049 could not be read back (CLI returned non-JSON), so it is cited from the c104w55r2 result only.
The row's "remaining: port Mac .mjs walkers to .py" is not needed: the .mjs walkers run on serverless through submit_walk.py (node inside the job), so the Mac no longer runs walks. The classic-cluster part is tracked by REQ-761-c27. The "Amr identity 401" note is not walk-related and was not re-tested.
No new App, job or dashboard created, so D-33 has nothing to delete. No new live walk submitted (row is not a UI feature: NOT-WALKABLE in the UI, proof is the earlier serverless walks above).

REQ-615 PASS d28e84d1d evidence: prior serverless walks 448460780010663 and 149821853169744 (my-gcp), 4cdd33d9f, submit_walk.py on dev
DONE d28e84d1d
