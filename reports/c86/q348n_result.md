On dev (86ad7a2fa): the label change ('App:' -> 'Agentic App:') failures no longer reproduce; prior result on branch scratch/c98_q348 (744cdc83a, DONE cdd6d939a) says the same. Missing: nothing in code; the full-suite run is not proven here.
REQ-348 1440x900 NOT-WALKABLE test-suite row, no UI; no screenshot exists. Evidence: local run on origin/dev 86ad7a2fa of v144_contract, v146_lakebase_build, v162_app_blocks: 343 passed, 2 skipped, 0 failed (venv with pytest, sqlglot, pyyaml, psycopg).
REQ-348 1280x800 NOT-WALKABLE same reason, same evidence.
Not proven here: v140, v164, v150, v157 and the full Python suite; the coordinator's serverless full-suite run is the proof for those. No code change, no App, job or other asset created.
DONE 78de1c8db
