# nb29 result (REQ-348)

Base: origin/dev 4ca26f988. Branch scratch/c98_nb29. No app or agent code changed; no fail-first test added (the named files already cover the behaviour).
Ran locally, python venv with requirements.txt deps, 3 files per run (no serverless run submitted):
- v144_contract_test.py + v162_app_blocks_test.py + v140_implement_test.py: 733 passed, 0 failed
- v146_lakebase_build_test.py + v150_first_run_once_test.py + v164_app_settings_decisions_test.py: 144 passed, 0 failed
(An earlier run in a venv missing sqlglot/psycopg showed 73 v140 failures and collection errors; that was my environment, fixed by installing requirements.txt, then re-run green.)
Ledger SHAs 63c6b4d01, 0c3ee452b, 17d2323ce are not on dev (rebased); the label tests read the label from the notebook on dev.
No App, job, alert, dashboard or Genie space created (D-33). Not worked on: full 27-file suite (coordinator CI), live walk.

REQ-348 ON-DEV 4ca26f988 test app/agent/tests/unit/v144_contract_test.py PASS (733 passed with v162_app_blocks_test.py, v140_implement_test.py; 144 passed with v146_lakebase_build_test.py, v150_first_run_once_test.py, v164_app_settings_decisions_test.py)
DONE 8f711a18d1680059cf3e095a8aa963ea79eba499
