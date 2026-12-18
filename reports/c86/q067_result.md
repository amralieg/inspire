# q067 result (REQ-067)
REQ-067 ALREADY-ON-DEV origin/dev afa25caf1: fix commits f151ab47f, 603057533, d37f2fab8, 0cbee9dd8 (Genie money total and count KPIs follow the App's closed-period, NULL-date and future-date rules; run total and App KPI read one money rule in shell_facts). No code change on this branch.
REQ-067 PASS-TESTS: v296_genie_money_parity_test.py, money_currency_split_test.py, v218_kpi_genie_parity_test.py, 110 passed (Python 3.13, pytest, sqlglot) on origin/dev afa25caf1. Red-before-fix was not re-run on the pre-fix commit.
REQ-067 PARTLY-SUPERSEDED by REQ-103 (Done, walked live): the row's "keep currencies apart" half was replaced by "unify all measures in one currency the user chooses". The remaining open half is "Genie total equals KPI total for the same filters".
REQ-067 NOT-WALKABLE in this session: the Genie-vs-KPI check needs a published MVP App plus a Genie space from a full MVP run on a money table. Walks wk067 and wk067r1 (builds ac83b936b, scratch App, both viewports, 0 console errors, 0 4xx/5xx) found no Genie space and no real money figure beyond assumed USD; both ended BLOCKED. A third walk needs an MVP build (hours, over the 3600s budget) and was not started. No apps, jobs, schemas or other assets created (D-33 nothing to delete).
Open candidates from wk067r1 (Medium, unconfirmed on a real run): A, a use case over two-currency data keeps one currency row (inspireValue.js valueSessionSql rn = 1); B, measured stake figures are not on any Start or Review KPI.
Not worked: the live Genie walk; candidates A and B.
DONE afa25caf1
