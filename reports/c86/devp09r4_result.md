# devp09r4 result (continues devp09r3) (REQ-1454 harvest)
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
devp09r3 run diagnosis (my-adp, raw outputs read): backend 344959339377729 TIMEDOUT at ~3070s (3000s limit, unsharded, no counts); shell 505780604024098 rc=1 "browserType.launch: Executable doesn't exist ... chromium_headless_shell" (playwright browser never installed); frontend 479446797388770 rc=7 "Cannot find module 'express'" (app/frontend tests require app/backend deps, only app/frontend was npm-installed), junit_tests=0. npm ci itself succeeded this time (no 'npm ci rc=' error).
devp09r3 fix (REQ-1471): serverless_ci_runner.node_setup() installs every folder the ci.yml job installs (NODE_DEPS) then `npx playwright install chromium`; the backend suite previously ran no npm ci. Fail-first tests test_every_node_suite_installs_the_dependency_folders_the_github_job_installs, test_node_setup_runs_npm_ci_per_folder_then_installs_the_playwright_chromium, test_node_setup_surfaces_a_failed_playwright_install: 3 failed before, test_serverless_ci.py 30 passed after. noCompanyNames 11/11, notebook cmp ok, bundle leaves no diff.
SERVERLESS CI HOLD (D-G13-14): no new serverless node-suite run submitted; node suites proven on GitHub CI for this branch via workflow_dispatch (run id below).
REQ-421 PASS py 288866920215095 on my-gcp (earlier run), 173 passed 0 failed
REQ-418 PENDING GitHub CI run 50443888559 (backend + frontend jobs, branch scratch/c98_devp09r3 @ bf5f93c5f); py part passed; screen row: walk at final build
REQ-426 PENDING GitHub CI run 50443888559 (app-shell-web jobs)
REQ-460 PENDING GitHub CI run 50443888559; screen row: walk at final build
REQ-484 PENDING GitHub CI run 50443888559 (py part passed); screen row: walk at final build
Created resources (D-33): none (no Apps, jobs, schemas or folders beyond my own work folder).
devp09r4 (elapsed ~1 min): GitHub CI run 50443888559 (branch scratch/c98_devp09r3 @ bf5f93c5f) is still in progress, 27 jobs, none finished yet. No failure to diagnose; no new serverless run submitted (D-G13-14 hold).
Created resources (D-33): none.
WAITING 50443888559 github when finished, read per-job conclusions with `gh run view 50443888559 --repo amralieg/inspire --json jobs`, write one PASS|FAIL line per row (screen rows as TESTS-PASS ... walk at final build), push, report DONE; if a job fails, read its log with a Haiku subagent and fix at the root with a fail-first test
