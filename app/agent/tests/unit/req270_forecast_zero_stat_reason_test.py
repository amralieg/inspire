"""REQ-270: a forecast page with no rows behind its Ask stat ('Trips forecast next day: 0') never shows a bare 0 or blank number:
the stat carries a plain reason in every App language that names the date the forecast starts after.
The checker runs against the real module and against a planted stub that leaves the stat bare."""
import os
import sys
import types

ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
SERVER = os.path.join(ROOT, "agent", "app_shell", "server")
if SERVER not in sys.path:
    sys.path.insert(0, SERVER)

import shell_sql  # noqa: E402

PAGE = {"id": "n01_u01", "layout": "forecast_cockpit", "result_table": "main.s.results",
        "kpis": [{"id": "next_day", "label": "Next day", "dataset": "rows", "expression": "COUNT(*)", "format": "integer"}]}
THROUGH = "2016-01-31"


def explains(mod, shown):
    """True when the stat with no rows behind it carries a reason in every language, each naming the start date."""
    got = mod.kpi_missing(PAGE, shown, 0, THROUGH)
    empty = got.get("empty") or {}
    codes = {lang["code"] for lang in shell_sql.kinds_registry()["tour"]["languages"].values()}
    return set(empty) == codes and all(THROUGH in text and "{through}" not in text for text in empty.values())


# The planted module: the forecast stat stays bare (the REQ-270 symptom).
BARE = types.SimpleNamespace(kpi_missing=lambda page, shown, rows, through="", checked=None: shown)

BLANK = {"now": None, "before": None}
ZERO = {"now": 0, "before": None}


def test_planted_bare_stat_is_caught():
    assert explains(BARE, BLANK) is False
    assert explains(BARE, ZERO) is False


def test_real_forecast_stat_with_no_rows_says_why_in_every_language_and_names_the_start_date():
    assert explains(shell_sql, BLANK) is True
    assert explains(shell_sql, ZERO) is True


def test_a_stat_with_rows_behind_it_is_left_alone():
    shown = {"now": 12, "before": 10}
    assert shell_sql.kpi_missing(PAGE, shown, 5, THROUGH) == shown
