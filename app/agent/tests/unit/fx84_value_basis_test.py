"""FX-84a: the build reads the user's saved Calculate answer and puts a value basis in the App settings."""
import json
import math
import os
import types

import pytest

ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))


def _row(amount=1_000_000, currency="USD", calculated=True, noun="claim", groups=(600, 400), typed=(), version=3, saved_at="2026-11-20 10:00:00"):
    inputs = [{"id": i, "source": s, "value": v} for i, s, v in typed]
    yearly = {"total": {"amount": amount}, "currency": currency, "calculated": calculated, "case_noun": noun,
              "parts": [{"inputs": inputs}]}
    yearly["total"]["currency"] = currency
    answers = {"plan": {"groups": [{"records_per_year": g} for g in groups]}}
    return {"answers": answers, "yearly": yearly, "version": version, "saved_at": saved_at}


def test_groups_give_cases_from_your_data(agent_ns):
    got = agent_ns["inspire_value_basis"](_row())
    assert got["amount"] == 1_000_000 and got["currency"] == "USD" and got["status"] == "calculated"
    assert got["cases_per_year"] == 1000 and got["cases_from"] == "your data" and got["case_noun"] == "claim"
    assert got["version"] == 3 and got["saved_at"] == "2026-11-20 10:00:00"
    assert "disclaimer" not in got


def test_a_typed_case_count_wins(agent_ns):
    got = agent_ns["inspire_value_basis"](_row(typed=[("incidents_per_year", "typed", 250)]))
    assert got["cases_per_year"] == 250 and got["cases_from"] == "your answer"


def test_typed_counts_that_disagree_fall_back_to_the_groups(agent_ns):
    got = agent_ns["inspire_value_basis"](_row(typed=[("incidents_per_year", "typed", 250), ("events_per_year", "typed", 300)]))
    assert got["cases_per_year"] == 1000 and got["cases_from"] == "your data"


def test_data_sourced_inputs_are_not_typed(agent_ns):
    got = agent_ns["inspire_value_basis"](_row(typed=[("events_per_year", "data", 77)]))
    assert got["cases_per_year"] == 1000 and got["cases_from"] == "your data"


def test_estimated_and_default_noun(agent_ns):
    got = agent_ns["inspire_value_basis"](_row(calculated=False, noun=""))
    assert got["status"] == "estimated" and got["case_noun"] == "record"


@pytest.mark.parametrize("row", [
    _row(amount=0), _row(amount=-5), _row(amount=float("nan")), _row(amount=float("inf")), _row(currency="usd1"), _row(currency="usd"),
    _row(groups=()), _row(groups=(0, 0)), {"answers": {}, "yearly": None, "version": 1, "saved_at": ""}, None,
])
def test_no_basis_when_the_answer_cannot_back_a_number(agent_ns, row):
    assert agent_ns["inspire_value_basis"](row) is None


def _settings(agent_ns, **extra):
    return agent_ns["implement_app_settings"](1, "T", ["p1"], None, "", "2026-11-22T00:00:00Z", {"app_access": "sp"}, **extra)


def test_settings_emit_value_basis_by_page_id(agent_ns):
    basis = {"amount": 5.0, "currency": "USD"}
    assert _settings(agent_ns, value_basis={"p1": basis})["value_basis"] == {"p1": basis}
    assert "value_basis" not in _settings(agent_ns)
    assert "value_basis" not in _settings(agent_ns, value_basis=None)


def test_a_missing_table_gives_no_basis_and_does_not_fail(agent_ns):
    cls = agent_ns["DatabricksInspire"]
    obj = cls.__new__(cls)
    obj.inspire_database = "cat.db"
    obj.logger = agent_ns["logging"].getLogger("fx84-value-basis")

    class Spark:
        def sql(self, text, args=None):
            raise RuntimeError("[TABLE_OR_VIEW_NOT_FOUND] The table or view cat.db.__inspire_value_answers cannot be found")
    obj.spark = Spark()
    assert obj._implement_value_basis({"key": (7,), "uc_id": "N01-U01"}) is None


def test_the_read_is_parameterized_and_returns_the_basis(agent_ns):
    cls = agent_ns["DatabricksInspire"]
    obj = cls.__new__(cls)
    obj.inspire_database = "cat.db"
    obj.logger = agent_ns["logging"].getLogger("fx84-value-basis")
    seen = []
    row = _row()

    class Row:
        def __getitem__(self, i):
            return [json.dumps(row["answers"]), json.dumps(row["yearly"]), row["version"], row["saved_at"]][i]

    class Spark:
        def sql(self, text, args=None):
            seen.append((text, args))
            return types.SimpleNamespace(collect=lambda: [Row()])
    obj.spark = Spark()
    got = obj._implement_value_basis({"key": (7,), "uc_id": "N01-U01"})
    assert got["cases_per_year"] == 1000
    text, args = seen[0]
    assert "__inspire_value_answers" in text and ":sid" in text and ":uc" in text and "N01-U01" not in text
    assert args == {"sid": "7", "uc": "N01-U01"}


def test_the_saved_one_million_reaches_the_app_the_build_makes(agent_ns):
    """REQ-484: the value the user calculated (1M) goes from the saved answer, through the build's own settings step, into the App's settings."""
    cls = agent_ns["DatabricksInspire"]
    obj = cls.__new__(cls)
    obj.inspire_database = "cat.db"
    obj.business_name = ""
    obj.logger = agent_ns["logging"].getLogger("fx84-value-basis")
    row = _row(amount=1_000_000)

    class Row:
        def __getitem__(self, i):
            return [json.dumps(row["answers"]), json.dumps(row["yearly"]), row["version"], row["saved_at"]][i]

    obj.spark = types.SimpleNamespace(sql=lambda text, args=None: types.SimpleNamespace(collect=lambda: [Row()]))
    for name in ("_genie_involved_tables", "_implement_siblings"):
        setattr(obj, name, lambda *a, **k: [])
    obj._implement_scope_columns = lambda *a, **k: {}
    obj._implement_app_admin = lambda *a, **k: ""
    obj._implement_alert_link = lambda *a, **k: ""
    obj._implement_mvp_dirs = lambda *a, **k: {"mvp": "/tmp/mvp"}
    modules = {"shell_core": types.SimpleNamespace(SETTINGS_VERSION=1), "shell_sql": types.SimpleNamespace(sibling_items=lambda *a, **k: [])}
    context = {"key": (7,), "uc_id": "N01-U01", "use_case": {"No": "N01-U01", "Name": "Claims"}, "job_id": 1}
    built = obj._implement_app_settings(context, modules, {"id": "p1"}, None, "", {"app_access": "sp"})
    basis = built["value_basis"]["p1"]
    assert basis["amount"] == 1_000_000 and basis["currency"] == "USD" and basis["cases_per_year"] == 1000
    assert basis["disclaimer"]["short"], "the App carries the estimate disclaimer with the figure"


def test_req507_an_approved_story_travels_into_the_app_settings(agent_ns):
    row = _row()
    row["answers"]["story"] = {"approved": True, "approved_by": "owner@example.com", "approved_at": "2026-11-20T10:00:00Z"}
    got = agent_ns["inspire_value_basis"](row)
    assert got["story"] == {"approved_by": "owner@example.com", "approved_at": "2026-11-20T10:00:00Z"}


def test_req507_an_unapproved_story_is_not_carried(agent_ns):
    row = _row()
    row["answers"]["story"] = {"approved": False, "owners": {}}
    assert "story" not in agent_ns["inspire_value_basis"](row)
    assert "story" not in agent_ns["inspire_value_basis"](_row())


def test_req654_a_value_past_the_yearly_cap_is_no_basis(agent_ns):
    assert agent_ns["inspire_value_basis"](_row(amount=2e10)) is None
    assert agent_ns["inspire_value_basis"](_row(amount=1e10))["amount"] == 1e10
    flagged = _row()
    flagged["yearly"]["too_large"] = True
    assert agent_ns["inspire_value_basis"](flagged) is None
    part = _row()
    part["yearly"]["parts"][0]["amount"] = 5e10
    assert agent_ns["inspire_value_basis"](part) is None
