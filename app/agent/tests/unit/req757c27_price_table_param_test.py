"""REQ-757-c27: statement 6 prices every product in $DBUs and names the (unverified) price table in exactly one place."""
import os
import re

REPORT = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "..", "..", "docs", "inspire_usage_report.sql")
MARK = "-- 6. Use Cases: Assets and DBUs by Product"


def _s6():
    sql = open(REPORT, encoding="utf-8").read()
    assert MARK in sql
    return "\n".join(l for l in sql.split(MARK, 1)[1].splitlines() if not l.lstrip().startswith("--"))


def test_the_price_table_is_named_once_and_every_price_join_uses_that_name():
    s6 = _s6()
    assert len(re.findall(r"centralized_system_tables\.list_prices", s6)) == 1, "price table must be named in one place only"
    assert re.search(r"WITH prices AS \(", s6)
    joins = re.findall(r"JOIN (\S+) p\b", s6)
    assert len(joins) == 2 and set(joins) == {"prices"}, joins


def test_must_keep_usd_columns_total_and_warehouse_share():
    s6 = _s6()
    for col in ("job_usd_dbus", "app_usd_dbus", "lakebase_usd_dbus", "warehouse_usd_dbus", "total_usd_dbus"):
        assert re.search(rf"\bAS {col}\b", s6), col
    assert "usage_quantity * p.pricing.default" in s6 and "nullif(t.ms, 0)" in s6
