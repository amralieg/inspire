# c131 batch2 walk

Script: app/scripts/live_walk/walkbatch2.mjs (rows 361 366 376 378 382 383 399 481 482 483 508 529 537 552).
Target App: inspire-walk-c130b4 (my-aws). Fixture: schema c131w2_fx (orders, customers).

| Run | Date (UTC) | State |
|---|---|---|
| my-aws 258595063793835 | 2026-12-21 | submitted (399/537 need --mvp-url; MVP run 973336442799674 still RUNNING) |

## Batch 2b (backend rows REQ-359 439 460 479 483)

Script: app/scripts/live_walk/walkbatch2b.mjs. Same App and session.

| Run | State |
|---|---|
| my-aws 316333937444116 | submitted |
| my-aws 816681660660060 | batch 2b re-run (479/483), still no plan call |
| my-aws 448735665247315 | batch 2 r3 (361 483 552) |
| my-aws 964441491481103 | batch 2b r3 (479 483) |
