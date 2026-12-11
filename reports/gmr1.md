# gmr1: App Genie counts 0 current rows while the page shows 274 open merge reviews

Class: PRODUCT (Genie-space generator instruction). REQ INS-AMR-34.

Evidence (read-only; my identity has no SELECT on the _out table, so the page's 274 was not recomputed):
- Genie history in the App's space: questions composed as "Run date 2026-12-10" returned 300 current rows (SQL: is_current = TRUE AND change_source <> 'delete' AND as_of_date = DATE '2026-12-10').
- The same questions composed as "Run date 2026-12-11" (today) returned 0. The SQL inner-joined run_log on CAST(ran_at AS DATE) = DATE '2026-12-11' with as_of_date = DATE '2026-12-10'.
- The page's "Run date" filter is as_of_date (shell_sql.py:1612-1616). The Genie space says only "as_of_date: Date the entity-matching result applies to" and "ran_at: Timestamp when the run completed", with no mapping from Run date to as_of_date. Genie reads "run date" as ran_at.
- Current-row filter is correct (shell_sql.py:465); it is not the cause.

Fix: inspire_lib.py (app/ and app/agent/agent/ copies, ~67693) adds to the Genie brief: the App's Run date is as_of_date, never ran_at.
Test: v142_scd_test.py::test_the_output_prompts_name_the_change_history gets one assert; absent on 03ab448f3e94.

Not worked on: the page's 274 itself (no SELECT), the agent's use of today as run date (shell_agent.py:119 already says data_through is not the run date), a redeploy.
Slip: ran `rm -f` on a nonexistent scratch file.

## r2 (resume)
- First CI (301510723453602, 5d01bb883e): red on a06_thin_notebooks (notebook pins the lib sha256) and v142 (generated agent notebook stale). Fixed by repinning the 4 notebooks (c200006018) and applying serverless regen 832669981009567 (6d84da4b35). Two red python/checks runs: 974238802909565 (before regen).
- Full CI 1059306065251216 on 6d84da4b35: a06, v142 and checks now green. Red: python_14of16 v200_kinds_artifacts_test::test_a_genie_room_for_a_decision_queue_kind_is_unchanged (golden hash of the Genie room text; my brief line changes it; an unchanged-room golden, decided test, not edited), plus backend 2/3, funit 1/2/3/6, shell 1/3, 18 frontend shards, mostly 120s timeouts and layout tests; none classified against dev (SAME-AS-DEV / FLAKE / NEW-REAL labels not done; no 3x reruns).
- Page 274 not recomputed (no SELECT on the _out table): a limit.
- Not worked on: the golden-hash decision, red-suite classification, redeploy.
- Over budget (6366s of 1800s: waited on CI); the lane waits were mine.
