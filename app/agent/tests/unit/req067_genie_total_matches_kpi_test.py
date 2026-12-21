"""REQ-067: the money figure a Genie answer reads equals the KPI total for the same filters, each currency apart. Both run on the same
rows, including undated, running-month and future rows, so a Genie read that skipped the App's window or NULL-date rule would differ."""
import datetime
import os
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import money_currency_split_test as base  # noqa: E402

shell_sql = base.shell_sql


def _stray_rows():
    this_month = datetime.date.today().replace(day=1).isoformat()
    return [
        {"value_at_stake": 1000.0, "currency_code": "AED", "channel": "web", "event_month": None},
        {"value_at_stake": 700.0, "currency_code": "AED", "channel": "web", "event_month": this_month},
        {"value_at_stake": 800.0, "currency_code": "USD", "channel": "web", "event_month": "2099-01-01"},
    ]


def _with_stray_rows(run):
    saved = list(base.ROWS)
    base.ROWS[:] = saved + _stray_rows()
    try:
        return run()
    finally:
        base.ROWS[:] = saved


def _kpi_totals():
    rows = base._run(shell_sql.kpi_query(base.PAGE, "exposure", {})[0])
    return {r["currency"]: r["value"] for r in rows if r["period"] == "now"}


def _genie_totals():
    expression, source, by = shell_sql.genie_money_query(base.PAGE, base.PAGE["kpis"][0])
    assert by, "a money KPI over several currencies names its currency column for Genie"
    rows = base._run(f"SELECT {by} AS currency, {expression} AS value FROM ({source}) GROUP BY {by}")
    return {r["currency"]: r["value"] for r in rows}


def test_the_genie_money_total_equals_the_kpi_total_per_currency_on_the_same_rows():
    kpi, genie = _with_stray_rows(lambda: (_kpi_totals(), _genie_totals()))
    assert kpi == genie == {"AED": 135.0, "USD": 50.0}


def test_a_read_of_the_raw_rows_would_not_match_so_the_check_can_fail():
    def raw():
        rows = base._run("SELECT currency_code AS currency, SUM(value_at_stake) AS value FROM stake_rows GROUP BY currency_code")
        return {r["currency"]: r["value"] for r in rows}
    raw_totals, kpi = _with_stray_rows(lambda: (raw(), _kpi_totals()))
    assert raw_totals != kpi
