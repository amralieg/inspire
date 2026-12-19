# devp09r2 result (continues devp09r1) (REQ-1454 harvest, dev e32c4d162)
Carried from devp09: runs pinned to e32c4d162 on my-gcp: backend 442702928624970, py 288866920215095, shell 442155488314818, frontend 133813764992705.
my-gcp outcomes: py SUCCESS (173 passed, 0 failed, 672s); backend/shell/frontend INTERNAL_ERROR before any test ran (backend: Exec format error 'node'; shell+frontend: FileNotFoundError 'npm'). Infrastructure, resubmitted once on my-adp.
Resubmitted on my-adp (pinned e32c4d162): backend 1078255962367181, shell 205050000283783, frontend 1089993094866071.
REQ-421 PASS py 288866920215095 on my-gcp, 173 passed 0 failed (v120_metadata_only_guard, req419_build_elite_evidence, v142_scd)
REQ-418 PENDING backend 1078255962367181, frontend 1089993094866071 (py part 288866920215095 passed); screen row: walk at final build
REQ-426 PENDING shell 205050000283783
REQ-460 PENDING backend 1078255962367181, frontend 1089993094866071; screen row: walk at final build
REQ-484 PENDING backend 1078255962367181, frontend 1089993094866071 (py part 288866920215095 passed); screen row: walk at final build
devp09r2 diagnosis: my-adp runs 1078255962367181 (backend), 205050000283783 (shell), 1089993094866071 (frontend) all INTERNAL_ERROR before any test ran: backend "Exec format error: node", shell/frontend "FileNotFoundError: npm". Infrastructure (runner), not the rows.
devp09r2 root cause chain (REQ-1471): the image has no usable node/npm; q1471g6r1 commits 418894678 and b69394ce9 (cherry-picked here) provision node via nodejs-wheel-binaries, but their proof run failed with "npm ci rc=1: Cannot find module '../lib/cli.js'": the wheel's bin/npm shim requires a file the wheel does not ship (real npm is lib/node_modules/npm/bin/npm-cli.js).
devp09r2 fix d79b88319: fix_npm_shim() rewrites bin/npm to run npm-cli.js; fail-first test test_provisioned_npm_runs_the_real_npm_cli_not_the_wheel_shim (failed before, test_serverless_ci.py 27 passed after). Closing grep: bin/npm is written only in fix_npm_shim, called from ensure_node. noCompanyNames 11/11 pass, notebook cmp ok.
Resubmitted pinned d79b88319 on my-adp (no my-gcp): backend 344959339377729, shell 505780604024098, frontend 479446797388770.
REQ-421 PASS py 288866920215095 on my-gcp (earlier run), 173 passed 0 failed
REQ-418 PENDING backend 344959339377729, frontend 479446797388770 (py part passed); screen row: walk at final build
REQ-426 PENDING shell 505780604024098
REQ-460 PENDING backend 344959339377729, frontend 479446797388770; screen row: walk at final build
REQ-484 PENDING backend 344959339377729, frontend 479446797388770 (py part passed); screen row: walk at final build
Created resources (D-33): none.
WAITING 344959339377729,505780604024098,479446797388770 my-adp read raw pass/fail counts per suite, write one PASS|FAIL line per row (screen rows as TESTS-PASS ... walk at final build); if npm ci fails again read its 'npm ci rc=' error line, record it, fix or FAIL; push, report DONE
