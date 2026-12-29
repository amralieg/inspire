import datetime as dt

import money_currency_split_test as base

shell_sql = base.shell_sql
SPEC_MONEY = {"currency": "per_currency", "window": {"periods": 3}, "statuses": ["closed", "paid"], "status_column": "status"}


def _month_back(n):
    first = dt.date.today().replace(day=1)
    y, m = first.year, first.month - n
    while m <= 0:
        m += 12
        y -= 1
    return dt.date(y, m, 1).isoformat()


def test_the_built_page_keeps_the_typed_periods_and_statuses_and_its_totals_follow_them(monkeypatch):
    money = shell_sql.money_rule_clean(dict(SPEC_MONEY))
    assert money["window"] == {"periods": 3} and money["statuses"] == ["closed", "paid"] and money["status_column"] == "status"
    page = dict(base.PAGE, money=money)
    rows = [dict(r, event_month=base.CLOSED) for r in base.ROWS] + [
        {"value_at_stake": 1000.0, "currency_code": "AED", "channel": "web", "event_month": _month_back(4)},
        {"value_at_stake": 7.0, "currency_code": "AED", "channel": "web", "event_month": _month_back(3)},
        {"value_at_stake": 11.0, "currency_code": "AED", "channel": "web", "event_month": _month_back(1)},
    ]
    monkeypatch.setattr(base, "ROWS", rows)
    sql, _ = shell_sql.kpi_query(page, "exposure", {})
    assert {(r["currency"], r["value"]) for r in base._run(sql)} == {("AED", 18.0)}, "three closed periods back are in, the fourth is out"
    two = shell_sql.kpi_query(dict(page, money=dict(money, window={"periods": 2})), "exposure", {})[0]
    assert {(r["currency"], r["value"]) for r in base._run(two)} == {("AED", 11.0)}, "the typed number of periods, not a fixed one, decides"


def test_the_built_page_totals_only_the_typed_statuses(monkeypatch):
    rule = shell_sql.money_rule_clean(dict(SPEC_MONEY))
    rows = [{"value_at_stake": 5.0, "status": "closed", "channel": "web"}, {"value_at_stake": 9.0, "status": "paid", "channel": "web"},
            {"value_at_stake": 70.0, "status": "open", "channel": "web"}]
    check = dict(shell_sql.money_check_queries(base._statused_page("SELECT value_at_stake, status, channel FROM facts", rule)))["statuses of rows"]
    assert "NOT IN ('closed', 'paid')" in check
    unfiltered = base._statused_page("SELECT value_at_stake, status, channel FROM facts", rule)
    monkeypatch.setattr(base, "STATUS_ROWS", rows)
    assert base._bad_rows(unfiltered, "statuses of rows") == 1, "the open row is not one of the typed statuses"
    typed = base._statused_page("SELECT value_at_stake, status, channel FROM facts WHERE status IN ('closed', 'paid')", rule)
    assert base._bad_rows(typed, "statuses of rows") == 0
