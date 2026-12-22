"""REQ-757-c27: statement 6 of app/docs/inspire_usage_report.sql is per-use-case, all amounts in $DBUs, has a total column,
and charges a shared warehouse by the use case's share of tagged query time. Runs the check over the real file plus planted mutations."""
import re
from pathlib import Path

SQL = Path(__file__).resolve().parents[2] / "docs" / "inspire_usage_report.sql"


def statement6(text):
    m = re.search(r"-- 6\. Use Cases: Assets and DBUs by Product.*", text, re.S)
    assert m, "statement 6 missing"
    return m.group(0)


def problems(s6):
    out = []
    if not re.search(r"AS total_usd_dbus", s6): out.append("no total_usd_dbus column")
    for col in ("job", "app", "lakebase", "warehouse"):
        if f"AS {col}_usd_dbus" not in s6: out.append(f"no {col}_usd_dbus column")
    if not re.search(r"usage_quantity \* p\.pricing\.default", s6): out.append("amounts not priced (raw DBUs)")
    if re.search(r"SUM\((?:u|x)\.usage_quantity\)", s6): out.append("raw DBU sum")
    if not re.search(r"w\.usd_dbus \* a\.ms / nullif\(t\.ms, 0\)", s6): out.append("warehouse not charged by tagged-query share")
    if "dbx_inspire_ai_usecase_name" not in s6: out.append("not grouped by use case tag")
    return out


def test_real_statement_keeps_every_rule():
    assert problems(statement6(SQL.read_text())) == []


def test_planted_mutations_are_caught():
    s6 = statement6(SQL.read_text())
    assert "no total_usd_dbus column" in problems(s6.replace("AS total_usd_dbus", "AS total"))
    assert "warehouse not charged by tagged-query share" in problems(s6.replace("w.usd_dbus * a.ms / nullif(t.ms, 0)", "w.usd_dbus"))
    assert "amounts not priced (raw DBUs)" in problems(s6.replace("usage_quantity * p.pricing.default", "usage_quantity"))
