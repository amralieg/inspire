# ttfucprofile result (REQ-0821 / REQ-590): where the time to first use case goes

No code change, no new run. Read-only: 23 task logs (the same 23 runs as reports/c75/ttfuc0821_result.md; my-adp n=18, my-gcp n=5), read with `jobs export-run`. Run start is the job `start_time`; log times are UTC, unwrapped across midnight. The split reproduces the earlier total (median 345 s here, 346 s there).

## Stage split (seconds, run start -> first `Parsed N use cases`)

| stage | start marker -> end marker | median s | p90 s | gcp med (n=5) | adp med (n=18) |
|---|---|---|---|---|---|
| S1 queue / compute start | job start -> first log line | 19 | 156 | 12 | 20 |
| S2 init, validate, metadata | first log -> `Starting tasks:` | 67 | 73 | 49 | 69 |
| S3 session setup + business context | `Starting tasks:` -> `Collecting batches` | 69 | 83 | 56 | 72 |
| S4 scan / evidence / classify | `Collecting batches` -> `Elected for generation` | 70 | 108 | 38 | 76 |
| S5 first model call to first parse | `Elected` -> first `Parsed N use cases` | 97 | 121 | 53 | 106 |
| total | job start -> first parse | 345 | 454 | 209 | 360 |

Stage medians do not add to the total median (medians of parts). S1 p90 is driven by 3 runs of the 12-13 concurrent batch (156 to 189 s waiting for compute). Target 207 s: gap to the all-runs median is 139 s; the gcp cut (209 s) is already at the target, so the adp-minus-gcp difference (151 s) shows where the gap lives: S5 +53, S4 +38, S2 +20, S3 +16, S1 +8.

## The 2 stages that hold the gap

1. **S5, first use-case call (97 s median; S5 and S4 together are 91 of the 151 s adp-vs-gcp difference, 60%).** The first parse only happens when the whole first batch answer is back; the call writes every use case of the batch before any is parsed. Time tracks the count in that first batch (n=23, correlation 0.78): 2 to 3 use cases take 32 to 39 s, 9 to 13 take 85 to 128 s (gcp 44 to 68 s, adp 93 to 128 s). Site: `app/agent/agent/inspire_lib.py` `_run_core` Pass 1 (`[Batch P1_n] Waiting for LLM response`), one call per table batch, parsed in one piece.
2. **S4, scan / evidence before the model call (70 s median, p90 108 s; the filter step `Filtering tables` -> `[EVIDENCE FIRED]` is 64 s median, max 181 s).** Table profiling runs serially, per table (row count, column stats, date range, top values, one query each, 0.5 to 1.2 s each, but 2 to 8 s gaps between statements and a progress write per table), then serial join checks, then one usage-signal query (`system.access.table_lineage`, 2 to 3 s, fails with a permission error on the walk app). All of this finishes before the first model call starts. Site: `inspire_lib.py` `_collect_discovery_evidence` (called from `_run_core`), the loops over `profiled` and `joins`, `collect_usage_signals`.

Not named but large (fixed, not in the top 2): S2+S3 together are about 136 s of serial setup with no use-case work: 18 to 20 s of silence from `PROMPT_TEMPLATES ... defined` to the first validation line (notebook/library load, cause not proven from the log), the session MERGE `tag=initialize` (`SessionMutationWriter.submit_and_wait` via `initialize_session`, called in `_run_core`; `Starting tasks:` -> its `SINGLE_WRITER FIRED` is 41 s median, 24 s of it in the gcp example), then the business-context call (11 to 17 s, `claude-opus` class model) which runs before the table scan, not alongside it.

## Smallest change per stage (estimates, not measured)

| stage | change | est. saving (median) | basis |
|---|---|---|---|
| S5 | First batch asks for a small first group (3 to 4 use cases) and the rest comes in the following call or batch; the first parse then lands at the small-batch time. | 50 to 60 s | runs with 2 to 3 use cases take 32 to 39 s against 97 s median; the rest of the run is unchanged in total |
| S4 | Profile tables concurrently (a thread pool over `profiled`) and run the usage-signal query in parallel with it; skip it when the permission check failed once. Evidence stays before the first call, same data. | 25 to 35 s | 64 s serial median; the longest single table is the floor |
| S3 | Start the business-context call at the same time as the tables scan and the session MERGE (the three do not depend on each other); `initialize` write without `wait=True` until the first progress write. | 20 to 30 s | business context 13 s plus `initialize` 24 to 41 s are serial now |
| S2 | Not proposed without a log of what the 18 to 20 s pre-validation gap and the table metadata load run; add timestamps there first. | unknown | cause not shown by the log |

S5 + S4 + S3 changes together: about 95 to 125 s of the 139 s gap if they hold. Never move the 3000 ms bar; none of these touches it.

## Not measured / limits

- Estimates above are from log gaps, not from a run with the change.
- No run with 100+ tables, and only my-gcp / my-adp (as in the base report); adp walks use 3 tables, gcp 2, so the adp-vs-gcp difference mixes workspace speed with table count and use-case count.
- Whether each run had the C65 merge build is still unproven (base report).
- Haiku subagent not used: logs were read by a script (one extractor, stage markers above), printed as medians only.

DONE 3856666fa
