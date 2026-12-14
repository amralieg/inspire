# REQ-590 time to first use case (TTFUC), measured on past Discover runs

Definition: minutes from the job run start (`start_time`) to the first `Parsed N use cases` line of the run's notebook log (agent v1.6.2 writes the use cases to the step table right after that line, so the board shows them seconds later; the value is a lower bound by those seconds). Log times are UTC. Source: `databricks jobs export-run` of each task run on my-gcp, my-aws, my-adp, my-uae. The tracking tables (`__inspire_step`) could not be read: Amr's user has no SELECT on them (App service principal owns them), so no grant was made.

## Coverage (what is NOT measured)

- Only agent version v1.6.2 is measurable. The four workspaces keep job history back to 2026-12-07 only, and every Discover run in it is v1.6.2 (three builds, below). The 2 older versions asked for: unknown, no run of an older agent exists in that history (run history older than 2026-12-07 is gone from these workspaces). A previous measurement (old agent, median 207 s, p90 432 s, n=45) is quoted in the ledger row for REQ-590, but its source file `briefs/req590_ttfuc.md` is not in this repo, so it is not reproduced here.
- Runs of 3 to 25 tables dominate (bakery sample, walk companies). No large-schema (100+ tables) Discover run with a parsed batch was found.

## Runs

| agent version | build | workspace | run id | start (UTC) | first use case (UTC) | minutes |
|---|---|---|---|---|---|---|
| v1.6.2 | 24673baab00a | my-uae | 599656939133535 | 2026-12-12 06:48:02 | 2026-12-12 06:52:11 | 4.1 |
| v1.6.2 | 24673baab00a | my-uae | 169328281555196 | 2026-12-12 06:49:40 | 2026-12-12 06:54:29 | 4.8 |
| v1.6.2 | 24673baab00a | my-uae | 1084715884103799 | 2026-12-12 09:29:00 | 2026-12-12 09:33:09 | 4.1 |
| v1.6.2 | 24673baab00a | my-uae | 978025083934014 | 2026-12-12 09:29:34 | 2026-12-12 09:34:14 | 4.7 |
| v1.6.2 | 24673baab00a | my-uae | 591346422095836 | 2026-12-12 11:34:55 | 2026-12-12 11:39:56 | 5.0 |
| v1.6.2 | 24673baab00a | my-uae | 159524646891633 | 2026-12-12 23:49:47 | 2026-12-12 23:54:09 | 4.4 |
| v1.6.2 | 24673baab00a | my-uae | 282130463008095 | 2026-12-12 23:50:35 | 2026-12-12 23:55:12 | 4.6 |
| v1.6.2 | 24673baab00a | my-gcp | 927795646522844 | 2026-12-13 07:21:12 | 2026-12-13 07:26:44 | 5.5 |
| v1.6.2 | 24673baab00a | my-adp | 771700359173679 | 2026-12-13 08:12:07 | 2026-12-13 08:17:53 | 5.8 |
| v1.6.2 | 24673baab00a | my-adp | 437061513327551 | 2026-12-13 08:12:17 | 2026-12-13 08:17:41 | 5.4 |
| v1.6.2 | 24673baab00a | my-adp | 842402591617504 | 2026-12-13 08:12:27 | 2026-12-13 08:18:24 | 5.9 |
| v1.6.2 | 24673baab00a | my-adp | 135241047276503 | 2026-12-13 08:12:38 | 2026-12-13 08:18:30 | 5.9 |
| v1.6.2 | 24673baab00a | my-adp | 37796604898244 | 2026-12-13 08:12:48 | 2026-12-13 08:18:21 | 5.5 |
| v1.6.2 | 24673baab00a | my-adp | 901119586905457 | 2026-12-13 08:12:58 | 2026-12-13 08:19:02 | 6.1 |
| v1.6.2 | 24673baab00a | my-adp | 858986035593783 | 2026-12-13 08:13:08 | 2026-12-13 08:20:43 | 7.6 |
| v1.6.2 | 24673baab00a | my-adp | 977037327057935 | 2026-12-13 08:13:18 | 2026-12-13 08:18:35 | 5.3 |
| v1.6.2 | 24673baab00a | my-adp | 1066007994459958 | 2026-12-13 08:13:27 | 2026-12-13 08:21:34 | 8.1 |
| v1.6.2 | 24673baab00a | my-adp | 1051861955250820 | 2026-12-13 08:13:37 | 2026-12-13 08:22:31 | 8.9 |
| v1.6.2 | b1ea724ed2d5 | my-aws | 881862494638469 | 2026-12-13 09:42:03 | 2026-12-13 09:46:54 | 4.8 |
| v1.6.2 | b1ea724ed2d5 | my-adp | 567095576826366 | 2026-12-13 13:35:31 | 2026-12-13 13:42:15 | 6.7 |
| v1.6.2 | b1ea724ed2d5 | my-adp | 706943466009216 | 2026-12-13 13:41:51 | 2026-12-13 13:48:11 | 6.3 |
| v1.6.2 | b1ea724ed2d5 | my-adp | 251115819189310 | 2026-12-13 13:42:38 | 2026-12-13 13:48:48 | 6.2 |
| v1.6.2 | b1ea724ed2d5 | my-gcp | 136982849244607 | 2026-12-13 13:56:11 | 2026-12-13 14:00:33 | 4.4 |
| v1.6.2 | dfaa475fc837 | my-uae | 843702368138200 | 2026-12-13 15:41:28 | 2026-12-13 15:46:06 | 4.6 |
| v1.6.2 | dfaa475fc837 | my-uae | 1058358062886099 | 2026-12-13 15:41:39 | 2026-12-13 15:46:59 | 5.3 |
| v1.6.2 | dfaa475fc837 | my-uae | 241357677488285 | 2026-12-13 15:41:46 | 2026-12-13 15:46:50 | 5.1 |
| v1.6.2 | dfaa475fc837 | my-uae | 988577711179107 | 2026-12-13 15:41:47 | 2026-12-13 15:49:01 | 7.2 |
| v1.6.2 | dfaa475fc837 | my-uae | 791511450011314 | 2026-12-13 15:56:37 | 2026-12-13 16:01:50 | 5.2 |
| v1.6.2 | dfaa475fc837 | my-gcp | 400187149941114 | 2026-12-13 16:34:13 | 2026-12-13 16:39:01 | 4.8 |
| v1.6.2 | dfaa475fc837 | my-adp | 894456795025933 | 2026-12-13 23:23:09 | 2026-12-13 23:29:50 | 6.7 |
| v1.6.2 | dfaa475fc837 | my-aws | 917319194273131 | 2026-12-13 23:35:59 | 2026-12-13 23:41:07 | 5.1 |

## Median per version and build

| version | build | runs | median min | min | max |
|---|---|---|---|---|---|
| v1.6.2 | 24673baab00a | 18 | 5.5 | 4.1 | 8.9 |
| v1.6.2 | b1ea724ed2d5 | 5 | 6.2 | 4.4 | 6.7 |
| v1.6.2 | dfaa475fc837 | 8 | 5.2 | 4.6 | 7.2 |
| v1.6.2 | all | 31 | 5.3 | 4.1 | 8.9 |

## Estimate for the current version (v1.6.2)

A Discover run of v1.6.2 lands its first use case about 5.3 minutes after the run starts (median of 31 runs on 4 workspaces, range 4.1 to 8.9). Of that, 2 to 3 minutes is cluster and notebook setup before the first log line, about 1 minute is business context, table scan and evidence, and the rest is the first use case generation call (one call of about 100 s to 140 s on a model of the Sonnet class, 3 to 25 tables). Expect the same 5 to 7 minutes for small and medium scopes; a larger scope adds batches that run in parallel, so the first batch should land in the same range, but no such run exists in the history to prove it (unknown). The comparison with older versions cannot be stated from these runs (unknown, see Coverage); the ledger's old-agent figure (median 207 s) is a different clock (it starts at the agent, not the job) and is not comparable to these minutes.

## App field

`GET /api/inspire/step-results` now returns `first_use_case_at` (ISO time of the first step after which the board shows a use case, null until then), computed by `firstUseCaseAt` in `app/backend/lib/runSummary.js`; test `app/backend/test/runSummary.test.js`. The Monitoring page can show it with the run start.
