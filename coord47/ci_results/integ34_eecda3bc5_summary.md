# integ34 (eecda3bc5) vs integ33 (023122672) CI fail lists

Run 1106588443016679 (integ34-full, 72 tasks, sha eecda3bc52c) vs run 364534143325506 (integ33-full, 72 tasks, sha 023122672f).
Counts are distinct failing test lines (shard key stripped, `sort -u`). Raw line counts in brackets.

| suite | integ34 | integ33 | NEW in integ34 | CLEARED |
|---|---|---|---|---|
| backend | 23 (46) | 1 (2) | 22 | 0 |
| checks | 1 (1) | 1 (1) | 0 | 0 |
| frontend | 267 (534) | 2 (4) | 265 | 0 |
| funit | 43 (86) | 30 (60) | 15 | 2 |
| installer | 0 | 0 | 0 | 0 |
| python | 0 | 0 | 0 | 0 |
| shell | 30 (60) | 7 (14) | 24 | 1 |
| **total** | **364** | **41** | **326** | **3** |

Net change: 364 - 41 = 323 = 326 - 3.

## Frontend grouping

The exported fail lines are test titles only. They carry no test-file path, so grouping by file is not possible from these exports. Each distinct frontend title appears exactly twice in the raw file (534 = 2 x 267), once in each of two shards.

Closest available grouping is by shard. Top 15 shards by NEW distinct lines:

| shard | NEW distinct |
|---|---|
| frontend_11of32 | 21 |
| frontend_31of32 | 20 |
| frontend_15of32 | 20 |
| frontend_4of32 | 19 |
| frontend_17of32 | 17 |
| frontend_10of32 | 17 |
| frontend_7of32 | 16 |
| frontend_8of32 | 15 |
| frontend_14of32 | 15 |
| frontend_18of32 | 13 |
| frontend_22of32 | 12 |
| frontend_16of32 | 11 |
| frontend_9of32 | 9 |
| frontend_27of32 | 9 |
| frontend_24of32 | 9 |

Frontend shard status: 25 of 32 shards exited rc=1 and each has fail lines. 7 shards exited rc=0.

## Environment vs assertion

- Env/load keyword hits (ERR_CONNECTION_REFUSED, Timeout, Timeout 30000ms, net::, browser closed, clone failed) in the distinct lines: 0 in every suite.
- Assertion vs environment cannot be split from these files. The lines are titles with no error text. Splitting needs the per-test error messages from the raw exports or the run logs.

## Shard status, integ34

- python: 16 of 16 shards rc=0, 0 fails.
- installer: rc=0, 0 fails.
- checks: rc=1, 1 fail line.
- backend: 4 of 4 shards rc=1.
- funit: 6 of 6 shards rc=1.
- shell: 8 of 12 shards rc=1, 4 rc=0.
- Every shard with rc=1 has at least one fail line. No rc!=0 shard is empty.

## Method and caveats

- Fail lists come from `coord47/ci/fails.sh` run against a copy of `runs.jsonl` in `~/c51/ops`. The workspace clone was not touched.
- `fails.sh` sends export stderr to `/dev/null`. A re-export of all 72 integ34 files parsed cleanly, so no shard was silently dropped.
- integ33 frontend has only 4 raw lines in its file, so the frontend NEW count is driven almost entirely by integ34.
