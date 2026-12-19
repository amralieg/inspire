# xreq531 REQ-531 (population_summary direction-aware, structured compared)
Row: High issue. Fix already on origin/dev (f61b7b7da compare reads, a99219024 and 41459e505 fail-first tests, 0e9fab44b direction-aware population_summary with structured compared, 7c0688e41 regen). No code change on this branch (0 lines added, 0 removed).
Tests at dev tip 3814bbfd0, run locally (pytest in a throwaway venv): u14b_direction_aware_compared, u14_record_population, req531b_compare_reads gave 26 passed. Fail-first evidence from q531 serverless run 613297698013448 on my-gcp: 8 failed before 0e9fab44b^, 9 failed before f61b7b7da^. Serverless re-proof at an earlier dev tip: q531n run 1057014676009580, 26 passed.
REQ-531 FIXED 3814bbfd0 on origin/dev, 26 tests pass, no code change needed
REQ-531 NOT-WALKABLE the Compared-to-the-rest line renders only in the record drawer of an installed App with a built MVP and discovered data. Install, discovery and MVP build do not fit one session, and dev's wkx6r9 walk also stopped at BLOCKED on the MVP build. No screenshots, no App URL. The passing test is the proof.
Created: nothing on any workspace (no Apps, jobs, alerts, dashboards, Genie spaces). Local venv /tmp/v531 only.
DONE 3814bbfd0
