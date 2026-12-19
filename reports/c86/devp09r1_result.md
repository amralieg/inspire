# devp09r1 result (REQ-1454 harvest, dev e32c4d162)
Carried from devp09: runs pinned to e32c4d162 on my-gcp: backend 442702928624970, py 288866920215095, shell 442155488314818, frontend 133813764992705.
my-gcp outcomes: py SUCCESS (173 passed, 0 failed, 672s); backend/shell/frontend INTERNAL_ERROR before any test ran (backend: Exec format error 'node'; shell+frontend: FileNotFoundError 'npm'). Infrastructure, resubmitted once on my-adp.
Resubmitted on my-adp (pinned e32c4d162): backend 1078255962367181, shell 205050000283783, frontend 1089993094866071.
REQ-421 PASS py 288866920215095 on my-gcp, 173 passed 0 failed (v120_metadata_only_guard, req419_build_elite_evidence, v142_scd)
REQ-418 PENDING backend 1078255962367181, frontend 1089993094866071 (py part 288866920215095 passed); screen row: walk at final build
REQ-426 PENDING shell 205050000283783
REQ-460 PENDING backend 1078255962367181, frontend 1089993094866071; screen row: walk at final build
REQ-484 PENDING backend 1078255962367181, frontend 1089993094866071 (py part 288866920215095 passed); screen row: walk at final build
WAITING 1078255962367181,205050000283783,1089993094866071 my-adp read raw pass/fail counts per suite, write one PASS|FAIL line per row (screen rows as TESTS-PASS ... walk at final build); if node/npm are missing again, fix the runner (serverless_ci_runner.py) with a fail-first test; push, report DONE
