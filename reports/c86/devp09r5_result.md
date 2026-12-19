# devp09r5 result (continues devp09r4) (REQ-1454 harvest)
Carried from devp09: runs pinned to e32c4d162 on my-gcp: backend 442702928624970, py 288866920215095, shell 442155488314818, frontend 133813764992705.
REQ-421 PASS py 288866920215095 on my-gcp, 173 passed 0 failed (v120_metadata_only_guard, req419_build_elite_evidence, v142_scd)
REQ-421 PASS py 288866920215095 on my-gcp (earlier run), 173 passed 0 failed
SERVERLESS CI HOLD (D-G13-14): no new serverless node-suite run submitted; node suites proven on GitHub CI for this branch via workflow_dispatch (run id below).
REQ-421 PASS py 288866920215095 on my-gcp (earlier run), 173 passed 0 failed
REQ-418 PENDING GitHub CI run 50443888559 (backend + frontend jobs, branch scratch/c98_devp09r3 @ bf5f93c5f); py part passed; screen row: walk at final build
REQ-426 PENDING GitHub CI run 50443888559 (app-shell-web jobs)
REQ-460 PENDING GitHub CI run 50443888559; screen row: walk at final build
REQ-484 PENDING GitHub CI run 50443888559 (py part passed); screen row: walk at final build
devp09r5: run 50443888559 still status=queued (27 jobs, none started) at ~1 min; nothing to diagnose, no new serverless run (D-G13-14 hold).
Created resources (D-33): none.
WAITING 50443888559 github when finished, read per-job conclusions with `gh run view 50443888559 --repo amralieg/inspire --json jobs`, write one PASS|FAIL line per row (screen rows as TESTS-PASS ... walk at final build), push, report DONE; if a job fails, read its log with a Haiku subagent and fix at the root with a fail-first test
