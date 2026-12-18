# q067c result (REQ-067)
REQ-067 FIXED-ON-DEV 4b8715de2: fix commits f151ab47f, 603057533, d37f2fab8, 0cbee9dd8 (Genie money total and count KPIs follow the App's closed-period, NULL-date and future-date rules; run total and App KPI read one money rule in shell_facts). No code change on this branch; nothing to fix (step 1).
REQ-067 PASS-TESTS 4b8715de2: v296_genie_money_parity_test.py, money_currency_split_test.py, v218_kpi_genie_parity_test.py, 110 passed (Python 3.13, pytest, sqlglot). Fail-first was added with the fix commits; not re-run on the pre-fix commit.
REQ-067 PARTLY-SUPERSEDED by REQ-103 (DONE, walked live): the "keep currencies apart" half was replaced by "unify all measures in one currency the user chooses". Remaining half: "Genie total equals KPI total for the same filters".
REQ-067 NOT-WALKABLE: the Genie-vs-KPI check needs a published MVP App plus a Genie space from a full MVP run on a money table (hours, over budget). Prior walks wk067 and wk067r1 (build ac83b936b, both viewports, 0 console errors, 0 4xx/5xx) found no Genie space and ended BLOCKED. No live walk started here; the passing tests are the proof.
Open candidates from wk067r1 (Medium, unconfirmed, not worked): A (inspireValue.js valueSessionSql rn = 1 keeps one currency per use case), B (measured stake figures on no KPI).
No apps, jobs, schemas or other assets created (D-33: nothing to delete).
DONE 4b8715de2
