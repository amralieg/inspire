# w1 state (builder batchwalk1, branch scratch/c131w1; other worktrees /home/amr.ali/c131/w1b scratch/c131w1b, /home/amr.ali/c131/w9 scratch/c131w9)

## Batch 3 (OPEN: the coordinator takes the result)
- Script: app/scripts/live_walk/walkbatch3.mjs (34 steps), notes app/walks/c131/batch3.md.
- Run: my-aws 343253670370114, still RUNNING at last check (elapsed 3200s). Results folder: /Workspace/Users/amr.ali@databricks.com/walks/c131-batch3_20261221T064406Z
- Waiter: python3 ~/.claude/hooks/waitfor.py --out /tmp/w_batch3.txt --dbx my-aws:343253670370114 (shell b1rsekt7k; /tmp/w_batch3.txt is written when it ends)
- Export: databricks workspace export-dir <results folder> <dir> -p my-aws; write batch3_result.tsv (REQ, PASS|FAIL, evidence); fix walk-bug FAILs and re-run; commit "test:".
- Rows (all UNPROVEN until the result is read): REQ-361 363 372 379 382 383 385 376 370 378 366 441a 442 457a 459 481 512d 512f 529 482 508 552 350 392 397 398 399 537 415 416 542. Honest BLOCKED by design (no UI surface): REQ-541 563 593g.

## Batch 1 (closed, 6/25 PASS)
- Run 244141738971106; result app/walks/c131/batch1_result.tsv; commit 0f9ef59c7. PASS: 1550 1551 1542 1546 248 079. Rest FAIL for missing prerequisites (published MVP App, REQ-067 args, --grouping, baseline); REQ-1543 possible product bug (Monitor heading is "Monitor", not the run name; suggested Medium); REQ-1540 and 1541 unproven.

## REQ-1474 (High)
- 971723618 on scratch/c131w1b: node and npm fetch fall back to registry.npmjs.org when the npm proxy times out (my-gcp). Needs a my-gcp CI re-run to close.

## w9 / c132 rows (scratch/c131w9)
- c5c7a400c w9.md: ALREADY-ON-DEV 118 147 181 185 186 197 210 225 251; BLOCKED 146 179 253.
- 64d58b275: REQ-224, REQ-244 ALREADY-ON-DEV (row-named tests); REQ-1197, REQ-1208 BLOCKED.
- 5ae1fe4859: REQ-109 205 328 BLOCKED (reasons in batchwalk1_c132.md).
