# fixttfuc1 result (REQ-0821 / REQ-590): time to first use case

Code on branch scratch/c79_fixttfuc1 (commit 0bff76e9bf, base origin/dev 216e52f090), all in `app/agent/agent/inspire_lib.py`:
- S4: `_collect_discovery_evidence` profiles tables on a bounded pool (`deep_profile_workers` = 4, range 1-16); profiles land in table order, a budget-spent or cancel error still stops the read and is re-raised after the finished profiles are kept. Same outputs.
- S5: `_pass1_dispatch_order` sends the smallest Pass 1 batch first; a run whose only batch holds 3+ tables (`pass1_head_min_tables` = 3) also gets a one-table head batch (smallest table, number after the real batches) sent first, so the first parse no longer waits for the whole batch answer. The real batch is unchanged; dedup removes repeats. Not a prompt or model change.
- Tests (extend `app/agent/tests/unit/v130_evidence_test.py`): `test_req0821_table_profiling_runs_in_parallel_...` (peak concurrency 2..workers, same profiles, tables_read_count) and `test_req0821_pass1_sends_the_smallest_batch_first_...`. They need the new code; run on the regenerated notebook: v130_evidence + a07_shared_findings_wired + req373_joined_dataset = 46 passed. Fail-before was not run separately against old code (the second test calls a method that did not exist; the first needs overlap that serial code cannot show).
- Checks: noCompanyNames 9/9 pass; cmp of both notebook copies identical; every code cell ast.parse; notebook 5,899,460 bytes (< 6,000,000); bundle script run (copies regenerated and committed). Embed check mode not run (needs a web build; no shell change).
- Not proven: final portfolio size/quality unchanged is argued (real batch untouched, head UCs deduped) but not measured; the first parse is the log marker, the head batch's UCs are saved with the pass, as before.

PROOF RUN (one run, my-gcp, serverless): run id 574728582269281, notebook from this branch uploaded to a scratch workspace folder, 3-table neutral fixture (accounts, customers, transactions of a retail-bank fixture schema), Standard Discovery, Discover Use Cases. Baseline: profile median 345 s (gcp 209 s, n=5; adp 360 s, n=18).

WAITING 574728582269281 read job start to first `Parsed N use cases` and the stage timings (S2..S5) from its task log, compare with 345 s (gcp 209 s), write them here
