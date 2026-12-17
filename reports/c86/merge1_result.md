# merge1 result (REQ-1454, REQ-1458, REQ-1262, REQ-1396)

Branch scratch/c98_merge1, merge tip 78d2e483ce1504fd96c58e9211fe5153ac6a63cd (fast-forwardable from origin/dev: dev is an ancestor). This result commit sits after the tip and is not part of it.

Merges, in order, --no-ff, reports/ dropped from each: c98_revstale1, c98_c1262, c98_hc8, c78_fixinstalltag2. Then a dist rebuild commit and one fix commit.

- c1262: only generated frontend/dist conflicted (rebuilt). Deploy give-up reverted to dev's 30 polls x 10 s ("after 5 minutes"); the c1262-added test test_a_deployment_that_succeeds_after_ten_minutes_is_still_deployed is removed with it (it is the un-skipped copy of tricrit2's skip-pending test; tricrit2 is not merged, so nothing un-skipped remains). COMPUTE_WAIT_LIMIT_S (30 min) kept.
- hc8: conflicted in installer/test/support.py with dev's richer requests stub; one requests_stub() now holds the full exception tree, Response, verbs (test_setup uses it).
- Fix commit: c1262's journey.mjs wrote "excluded table(s)", which failed pluralText test; reworded at the source (closing grep of (s) in live_walk: none left).

| suite | merge tip | origin/dev |
|---|---|---|
| app/installer/test | 371 passed, 2 skipped | 358 passed, 2 skipped (377 with v130) |
| v130_ailogs_test.py | 19 passed | 19 passed |
| v166 (app_shell_boundary, settings_owners, names_bound_once) | 47 passed | not run |
| backend node --test (4757 tests) | 4752 pass, 3 skipped, 4 fail (after the plural fix; see below) | 4745 pass of 4753, 3 skipped, 5 fail |
| noCompanyNames + repoRoot | 15 pass | n/a |

Backend failures on the tip, all four also fail on origin/dev (pre-existing): c92MissingTable500 "(b) must keep ... 403"; "a run skips a chosen table the App cannot read ..."; "a strategy or use case file the App cannot read ..." (REQ-418); "a Databricks AI notebook run checks only the chosen use cases' tables". Fixed by the merge: dev's parseExactJson test. Fixed by me: pluralText. The installer-python backend test fails only without pytest on PATH (passes with it, 1/1). v166_run_facts and v166_use_case_owners need psycopg: not run.

Notebook: both copies identical (cmp), 5,904,287 B (< 6,000,000), every code cell ast.parse ok, bundle script leaves no diff, embed check passes, gen_notebooks current, npm run build passes.

Leak gate: noCompanyNames passes. secret_scan on changed files flags fixture emails me@example.test in installer/test/test_release.py:430,479 (new from the merged branches; default allow-list covers example.com/org/net, not .test) and a pre-existing one in v163_hold_gate_test.py. Decided test, so not edited: needs a decision (rename to example.com).

No App, job, alert, dashboard or Genie space was created (no live walk in this task). Temporary dev worktree at /home/amr.ali/c98w/merge1/devwt was used for the baseline.

DONE 78d2e483ce1504fd96c58e9211fe5153ac6a63cd
