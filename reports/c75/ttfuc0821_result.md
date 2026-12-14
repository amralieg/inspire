# ttfuc0821 result (REQ-0821, High)

REQ-0821 MEASURED n=23 median 346 s p90 455 s (target: faster than 207 s median) runs 598521840755478,752703722508492,720722730920838,499631412910709,894456795025933,251115819189310,706943466009216,567095576826366,1051861955250820,1066007994459958,977037327057935,858986035593783,901119586905457,37796604898244,135241047276503,842402591617504,437061513327551,771700359173679,207787510391903,371744740461413,102507522386642,233869935396472,170275832625352; MERGE-FAIL 0/23

Same definition as reports/c70/req590_ttfuc.md: job run start_time to the first `Parsed N use cases` line in the task log (log times UTC; export-run of each task run). Result: not faster than 207 s on either cut.

| cut | n | median s | p90 s |
|---|---|---|---|
| all runs since the C65-CAND-MERGE merge (2026-12-13 03:49 UTC) | 23 | 346 | 455 |
| runs of 2026-12-14 only | 9 | 232 | 376 |
| runs of 2026-12-14 from 15:00 UTC | 6 | 228.5 | 273 |

- Scope: every run of a go/inspire walk or Inspire AI job on my-adp (48 jobs) and my-gcp (35 jobs) with start at or after the merge: 70 task runs read; 25 log a `Parsed N use cases` line. Excluded: 1 CANCELED run (205 s) and 1 run of agent 1.6.0 (357 s); 23 SUCCESS runs of agent 1.6.2 counted. Runs without that line (no use case reached, failed, cancelled, or non-Discover) are not in n. Whether each run's agent build contains the MERGE fix is not proven (the build id is not in the log); all are dated after the merge.
- The 12-13 batch (10 runs started 10 s apart, median 355 s) is a concurrent load test and inflates the all-runs cut; the 12-14 runs are mostly single walks.
- "Candidate table ... could not be written" appears in 0 of the 70 task logs (0/23 counted runs). No MERGE failure reproduces; no code or test change.
- The ledger's 484 s / 587 s, n=17 is not reproduced: no cut here gives a median above 346 s. Its run ids are unknown to this builder.
- Not comparable (unknown): the 207 s / 432 s figure, which reports/c70/req590_ttfuc.md says uses a different clock (starts at the agent, not the job). On the job clock, no earlier agent is measurable.
- Not measured: my-aws and my-uae (not asked); runs older than the merge; large schemas (100+ tables).

| workspace | run id | start UTC | TTFUC s |
|---|---|---|---|
| my-adp | 771700359173679 | 2026-12-13 08:12:07 | 346 |
| my-adp | 437061513327551 | 2026-12-13 08:12:17 | 324 |
| my-adp | 842402591617504 | 2026-12-13 08:12:27 | 357 |
| my-adp | 135241047276503 | 2026-12-13 08:12:38 | 352 |
| my-adp | 37796604898244 | 2026-12-13 08:12:48 | 333 |
| my-adp | 901119586905457 | 2026-12-13 08:12:58 | 364 |
| my-adp | 858986035593783 | 2026-12-13 08:13:08 | 455 |
| my-adp | 977037327057935 | 2026-12-13 08:13:18 | 317 |
| my-adp | 1066007994459958 | 2026-12-13 08:13:27 | 487 |
| my-adp | 1051861955250820 | 2026-12-13 08:13:37 | 534 |
| my-adp | 567095576826366 | 2026-12-13 13:35:31 | 404 |
| my-adp | 706943466009216 | 2026-12-13 13:41:51 | 380 |
| my-adp | 251115819189310 | 2026-12-13 13:42:38 | 370 |
| my-adp | 894456795025933 | 2026-12-13 23:23:09 | 401 |
| my-gcp | 170275832625352 | 2026-12-14 06:48:54 | 210 |
| my-adp | 499631412910709 | 2026-12-14 08:17:40 | 376 |
| my-gcp | 233869935396472 | 2026-12-14 09:46:37 | 253 |
| my-gcp | 102507522386642 | 2026-12-14 15:48:02 | 206 |
| my-gcp | 371744740461413 | 2026-12-14 15:48:29 | 206 |
| my-adp | 720722730920838 | 2026-12-14 22:26:01 | 273 |
| my-adp | 752703722508492 | 2026-12-14 22:30:37 | 243 |
| my-adp | 598521840755478 | 2026-12-14 22:36:16 | 232 |
| my-gcp | 207787510391903 | 2026-12-14 23:10:03 | 225 |

DONE 6a818ff65
