# fix070 result (REQ-070, High)

Root cause: the `ci` workflow (id 412558311) was `disabled_manually` in the repository's Actions settings. Triggers in ci.yml are valid (push on dev, v15/**, wip/**; pull_request on dev; workflow_dispatch). No path filter or parse error. A disabled workflow starts no runs, so none started after 11 Nov.
Why the last runs failed (11 Nov, e.g. run 43106132380): product test failures, not workflow faults. Failing jobs: python unit shards 2,4,5,6,7,9 (e.g. tests/unit/v120_elite_run_smoke_test.py::test_ultra_high_run_end_to_end and ::test_ultra_high_zero_elite_all_fatal_ships_high_tier_fallback: "unexpected LLM prompt ... STRATEGY_ALIGNMENT_PROMPT"), frontend browser suite 1-4, backend node suite, notebook/size/embed/leak checks, release gate. These were on 11 Nov code; current dev is untested. Not fixed here (non-goal).

Fix: `gh workflow enable ci` (state now `active`). No workflow file change was needed and no test was weakened.
Files changed: none (this result file only).

Proof:
- ci run 49252510019 on lane/c72_fix070 (workflow_dispatch, queued 2026-12-14T09:17Z): https://github.com/amralieg/inspire/actions/runs/49252510019 - result pending.
- The next push to dev now triggers ci on push.

WAITING 49252510019
