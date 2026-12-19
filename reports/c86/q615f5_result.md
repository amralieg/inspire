# q615f5 result (REQ-615)
Branch scratch/c98_q615f5 from origin/dev fb6fad74e. No earlier c98_q615* builder branch existed.

REQ-615 NOT-WALKABLE scratch/c98_q615f5 fb6fad74e. Step 1: the row is already satisfied on origin/dev, so no code change. The row asks for Mac .mjs walkers ported to .py so walks run on Databricks serverless. On dev: 945e4fc52 (scope_walk.py, offline_walk.py, test app/agent/tests/unit/req615_python_walker_test.py), 218f9983e, 63be14060 (submit_walk.py, walk_job.py). Earlier proof: c104w55r2 (4cdd33d9f) ran the setup-skip, REQ-630 and REQ-626 walks as serverless jobs on my-gcp, runs 989650302329049, 448460780010663, 149821853169744.
Not run by me: the unit test (pytest is not installed on this Arclet; a local run is not evidence anyway) and a fresh install or walk. The row is tooling, not a UI feature, so there is no UI acceptance check to walk.
Not covered here: the "Amr identity 401" note and the semunity recipe in the row (other sessions); the classic-cluster part is REQ-761-c27.
Created: no Apps, jobs, alerts, dashboards or Genie spaces (D-33: nothing to delete).

DONE fb6fad74e
