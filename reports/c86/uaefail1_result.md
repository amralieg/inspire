# uaefail1 (C94-UAE-RUNFAIL) result

Window: my-uae job runs started in the last 2 h (158 runs, 130 finished, 42 failed = 32%). AI001UC readiness/preview runs: 26 finished, 18 failed (69%); the other 112 finished runs failed 24 (21%, mostly live-walk runs of other sessions, not examined).

| job | runs | failed | top error |
|---|---|---|---|
| AI001UC002 readiness preview | 12 | 10 | Settings: no step of this notebook reads act_now_amount, ... (6), then one each of group_by data value, MLflow no signature, not_applicable min_topk_stability without denominator, no VALUE_AT_STAKE_FORMULA |
| AI001UC006 readiness (+repair) | 7 | 4 | Settings: no step reads act_now_share, ... (3); ILLEGAL_SEQUENCE_BOUNDARIES (1) |
| AI001UC001 preview validation | 5 | 3 | Duplicate entity_id and segment_or_item (2); no VALUE_AT_STAKE_FORMULA (1) |
| AI001UC001 readiness | 4 | 1 | Settings: no step reads act_now_amount, ... |

Cause: not a my-uae platform limit (no quota, capacity, concurrency, warehouse, grant or stale-path error in any run). All failures are the walk1233e build loop (execution=Here, run_profile=preview) rejecting the AI-written draft notebook through go/inspire's own validators, then repairing it. Each UC002 retry fails on a different error and the sequence ends SUCCESS (runs 737362920479603 06:08, 74133412825496 06:19); UC001 and UC006 also reached SUCCESS. Dominant error (10 of 18): the readiness diagnostic cell (run_use_case that only measures and returns "Readiness diagnostic completed") reads the settings only as widgets and never by name in a step, so inspire_check_settings_read (app_shell result_history.txt, inspire_unread_settings) raises under trigger build. The diagnostic notebook text is written by the AI at run time, not by any file in this repo or in /home/amr.ali/c93 scripts (grep for READINESS_JSON finds nothing), so there is no launcher default to move.

Evidence run ids: 675057587878570 (denominator), 977831317262529 (sequence boundaries), 749032531521025 and 979784337218930 task output (settings unread, notebook inspected via export-run).

Fix: none made. A profile move to my-aws would not change these failures (same validators, same walk), so none was made. Before 18/26 failed AI001UC runs; after: unchanged (no change made).
Open candidate (not done, needs coordinator decision, Medium): skip the settings-read check, or tell the AI to read settings in the diagnostic cell, so the diagnostic stops costing one failed run per UC (about 10 of 18 failures). Needs a benchmark per CLAUDE.md before adding anything.

Created assets: none. Not worked on: cancelling runs, the 24 non-AI001UC failures, the c44-int-walk runs.

DONE 077494bb5
