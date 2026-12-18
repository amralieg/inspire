# q531 REQ-531 (population_summary direction-aware, structured compared)
Row: High issue. Fix already on origin/dev (f61b7b7da compare reads, a99219024 and 41459e505 fail-first tests, 0e9fab44b direction-aware population_summary with structured compared, 7c0688e41 regen). No code change needed on this branch.
Serverless proof on my-gcp, run 613297698013448 (pytest, serverless env v4, tests u14b_direction_aware_compared, u14_record_population, req531b_compare_reads):
- origin/dev (0ff89ebb9): 26 passed.
- before 0e9fab44b^ (u14b + u14): 8 failed, 9 passed (direction kwarg missing, no compared key, no money_words).
- before f61b7b7da^ (req531b): 9 failed (compare-read methods missing).
Note: u14_record_population_test.py was edited in 0e9fab44b to also assert compared.rank; count, text and sentence assertions are unchanged (nothing weakened).
Live walk: not done. The Compared-to-the-rest line renders only in the record drawer of a built MVP App with discovered data; no such scratch App exists and a full build exceeds this session. Evidence is the serverless test run.
Created: workspace folder c98_q531 (bundle.tgz, runner.py) on my-gcp, deleted; no Apps, jobs (ephemeral submit runs only), alerts, dashboards or Genie spaces.
REQ-531 FIXED 0ff89ebb9 DEV-PROVEN 0ff89ebb9 613297698013448 NOT-WALKABLE (needs a built MVP App; not stood up for this row)
DONE 0ff89ebb9
