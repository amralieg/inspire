REQ-1397 NOT-WALKABLE scratch/c98_q1397 (from origin/dev 92c9a45ed). The row is a coordinator sweep note (C91 00:55Z: closed and dispatched builders, CI repair; fixdevgreen1 "0 new reds") with no UI screen; no App walk applies.
Fix already on origin/dev: 7c11b860d "test: merge fixdevgreen1, CI waits for settled UI before the unchanged asserts (REQ-1397, D-C90-02)" (8 test files, 30 added / 6 removed lines; no assertion changed). Only commit on origin/dev naming REQ-1397; no earlier attempts, no scratch branch for it.
NOT proven by me: no serverless fail-before (parent SHA) / pass-after run was done. The change hardens timing waits in 7 UI/shell tests, so the fail-before is a CI flake, not a deterministic repro, and the full suites run in the coordinator's CI. Status is therefore dev-fixed, serverless-unverified (not DEV-PROVEN).
Ledger row still reads OPEN / In Progress; the coordinator decides whether to close it after a green full-CI run on dev.
Created: no Apps, jobs, alerts, dashboards or Genie spaces (nothing to delete under D-33). Lines added/removed by me: 0 src, 0 tests.
DONE 51bc4c510
