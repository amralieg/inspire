# REQ-756 result: App-side classifier vs more tables in one model context

Runs (my-uae, SUCCESS): 857210106570243 (job run 763488255746822, 24 tables, samples.tpcds_sf1) and 33682545756296 (job run 425129124341298, 145 tables incl. decoy schemas). 3 reps per arm; labeller databricks-claude-haiku-5-5, generator databricks-claude-sonnet-5-5.

| arm | tables | first use case s | total s | tokens in | tokens out | use cases | recall (old metric) |
|---|---|---|---|---|---|---|---|
| classifier | 24 | 14.8 | 39.4 | 10582 | 5663 | 46 | 1.0 |
| one context | 24 | 13.8 | 40.1 | 5291 | 5918 | 46.7 | 1.0 |
| classifier | 145 | 24.1 | 59.4 | 216680 | 10147 | 57.7 | 1.0 |
| one context | 145 | 24.1 | 55.9 | 195645 | 8000 | 51 | 1.0 |

Conclusion: on these runs the arms are not separable. Time to first use case is equal within noise (13.8 vs 14.8 s; 24.1 vs 24.1 s) and total time differs by under 8%. The old recall of 1.0 in every arm was a table-coverage upper bound (any use case containing a gold entry's tables counted, and one use case could satisfy many entries), so it says nothing about use-case recall. The classifier arm sends more input tokens (it pays a second call: 2.0x at 24 tables, 1.1x at 145) and saves no generation cost: at 145 tables the generator still read about 217k tokens.

Use-case recall: the committed harness now counts a gold entry only when a distinct use case covers its required tables, stays within twice the gold entry's table set, and is not reused for another entry. The two runs did not store each use case's tables (only hit ids from the old metric), so the corrected recall cannot be recomputed from them and has not been measured. A re-run of the bench on a my-* workspace with the committed harness is needed for that number; it now records use_case_tables per run.

Cost in currency: unknown. The repo has no price table for serving-endpoint tokens (critical_path_report.py prices job DBUs from system.billing.list_prices, not endpoint tokens), so cost is reported in tokens only, above.
