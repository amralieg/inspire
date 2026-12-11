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
