# c122b7 parallel-discovery review (REQ-1535, REQ-1557, REQ-1558)

Evidence: run 281714188080064 (my-aws, session 1797788478010555221). Code: `app/agent/agent/inspire_lib.py` (hand-edited copy; notebooks are generated from it).
Limits already in the code: one shared in-flight LLM limit, `AIAgentManager` with `AdaptiveConcurrencyLimit` (AIMD): ceiling `global_max_parallelism` = 20, a throttle halves it (at most once per burst), floor `ai_concurrency_floor` = 4, +1 slot per 10 successes. Every `_call_ai_query` retries a 429/5xx with backoff inside the manager. So a stage that fans out is already bounded by one shared limit; the loops below were simply never fanned out.

## Stage table (stages with an LLM call loop that matter for wall time)

| Stage | Today (evidence) | Sequential? | Change | Expected | Throttle risk |
|---|---|---|---|---|---|
| deep_value (`_deep_value_shortlist`, 157 calls, one per shortlisted use case) | ~33 min (18:07-18:40Z), silent gaps 9.5 and 14.6 min, "unattributed" in the step ledger | yes, a plain `for` loop | bounded pool (`llm_stage_concurrency`, default 8), 429 backoff, own stage + a progress step every 2 min | 157 calls / 8 = ~20 rounds of ~12 s: ~4-5 min | low-medium: 8 of the 20 shared slots; AIMD halves on a burst, the backoff wrapper retries a 429 that escapes the manager |
| Full text of selected use cases (`_write_full_text`, `full_text_batch_size` 8) | ~8 batches x ~70 s = ~15 min | yes, a plain `for` loop over batches | same pool and backoff; batches are independent (each reads only its own use cases); results are applied in batch order | ~2-3 min (8 batches in one wave) | low: 8 calls at once, each long (~70 s), so a low request rate |
| Global semantic dedup (`_deduplicate_use_cases`) | ran 3 times | n/a (one big call) | the 2nd and 3rd call are the elite dedup (`_dedup_elite_overlap`, Ultra High) and a retry path; a call whose use cases all came out of an earlier dedup is skipped (reason logged); a use case the dedup never saw is still reviewed | -2 calls of the thinker model | none (fewer calls) |
| Review (REVIEW_USE_CASES_PROMPT) | twice | n/a | same cause as dedup (the prompt is the dedup prompt) | see dedup | none |
| Quality Gates | twice | n/a | not a re-run: `_phaseG_run_quality_gates` and `_phaseQ_run_integrity_gates` are two steps under one stage name, plus the per-use-case gate for a user-named use case (`_generate_named_request_use_case`). Kept; reason written in the code comment and in c122b7.md | none | none |
| Filter Business Tables | twice (10.4 and 3.6 min) | batches parallel already (`ParallelExecutor`) | second run is the RETRY_1/RETRY_2 loop for tables the classifier did not return (`_filter_business_tables_with_batching`): needed by design (an unclassified table is never dropped silently). Not changed; a miss rate that triggers it is a prompt/endpoint issue for REQ-1547..1549's brief | unchanged | n/a |
| Candidate gates / scoring (`_run_candidate_stages`) | not in the evidence list | batches via the shared manager | none | n/a | n/a |

## Other sequential LLM loops found by a static scan (not touched: no wall-time evidence, or they run inside an already parallel caller)
`_run_strategy_alignment`, `_assign_to_user_domains`, `_run_elite_judge`/`_judge_batch`, `_filter_use_cases_by_goal_alignment`, `_merge_small_domains`, `_split_mega_domains`, `_merge_duplicate_subdomains`, `_detect_subdomains_for_domain`, `_process_subdomain_batch`, `_score_combined_value_and_quality`, `_score_best_of_best`, `_translate_batch`, `_match_narrow_tables`. Each has a loop around `run_worker`/`_call_ai_query` without a pool in the same function (many are retry loops or run per item from a parallel caller). They are candidates for a later brief once the step ledger shows their wall time; the bounded helper added here (`inspire_run_bounded`) is the one to reuse.

## Default chosen
`llm_stage_concurrency` = 8: less than half of `global_max_parallelism` (20), so a stage that fans out leaves slots for the calls other threads make, and one AIMD halving (20 -> 10) still leaves it a fair share. Allowed range 1-32; it is clamped to the manager ceiling at run time because every call still passes through the shared limiter.
