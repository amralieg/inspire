import datetime
import os
import sys

TESTS = os.path.dirname(os.path.abspath(__file__))
if TESTS not in sys.path:
    sys.path.insert(0, TESTS)

import money_currency_split_test as money  # noqa: E402
import shell_sql  # noqa: E402
from v296_genie_money_parity_test import KPI_LABEL, ROWS, _app_totals, _genie_query, _genie_totals  # noqa: E402

THIS_MONTH = datetime.date.today().replace(day=1).isoformat()
STRAY = [
    (1000.0, "AED", "web", None, None),
    (700.0, "AED", "web", THIS_MONTH, None),
    (800.0, "USD", "web", "2099-01-01", None),
]


def test_the_genie_block_query_equals_the_app_kpi_per_currency_with_undated_running_month_and_future_rows(agent_ns):
    rows = ROWS + STRAY
    query = _genie_query(agent_ns, money.PAGE, KPI_LABEL)
    assert _genie_totals(query, rows) == _app_totals(rows) == {"AED": 135.0, "USD": 50.0}


def test_the_genie_block_query_keeps_each_currency_apart_so_no_row_is_a_mixed_total(agent_ns):
    totals = _genie_totals(_genie_query(agent_ns, money.PAGE, KPI_LABEL), ROWS + STRAY)
    assert set(totals) == {"AED", "USD"} and totals["AED"] != totals["AED"] + totals["USD"]
