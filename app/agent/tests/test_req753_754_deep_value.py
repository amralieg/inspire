"""REQ-753 / REQ-754-c27: every shortlisted use case leaves discovery with a deep value (formula, inputs with a source or an
assumption, ramp, cost, low <= expected <= high), whether or not it matches a kind."""
import json
import os
import sys
import types

HERE = os.path.dirname(os.path.abspath(__file__))
UNIT = os.path.join(HERE, "unit")
if UNIT not in sys.path:
    sys.path.insert(0, UNIT)

from v120_artifacts_support import make_inspire  # noqa: E402

DEEP = {"formula": "tickets_per_year * minutes_saved * cost_per_minute",
        "inputs": [{"name": "tickets_per_year", "value": 12000, "source": "data"},
                   {"name": "minutes_saved", "value": 6, "source": "assumption"},
                   {"name": "cost_per_minute", "value": 0.9, "source": "assumption"}],
        "ramp": [0.25, 0.6, 1.0], "cost": 40000, "low": 30000, "expected": 65000, "high": 90000}
ODD = {"No": "N01-U01", "Name": "Zorblax quantum lattice tuning", "Statement": "Tune the zorblax lattice", "Analytics Technique": ""}


def test_unknown_kind_gets_formula(agent_ns):
    assert agent_ns["inspire_use_case_kind"](dict(ODD)) is None
    source = agent_ns["inspire_kind_lines"](dict(ODD, **{"Deep Value": DEEP}))["value_source"]
    assert source and "tickets_per_year" in source


def test_shortlist_leaves_discovery_with_deep_value(agent_ns):
    calls = []

    def call(**kw):
        calls.append(kw["prompt_name"])
        return json.dumps(DEEP)
    worker = make_inspire(agent_ns, ai_agent=types.SimpleNamespace(_call_ai_query=call))
    ucs = [dict(ODD), dict(ODD, No="N01-U02")]
    agent_ns["DatabricksInspire"]._deep_value_shortlist(worker, ucs)
    assert len(calls) == 2
    for uc in ucs:
        deep = uc["Deep Value"]
        assert deep["formula"] and deep["inputs"] and deep["ramp"] and deep["cost"] is not None
        assert all(item["source"] or item.get("assumption") for item in deep["inputs"])
        assert deep["low"] <= deep["expected"] <= deep["high"]


def _docs_ok(agent_ns):
    about = agent_ns["inspire_kind_about"](dict(ODD, **{"Deep Value": DEEP}))
    assert about and any("tickets_per_year" in line for line in about), about
    for line in about:
        body = line.partition(": ")[2]
        assert body.strip() and not any(p in body.lower() for p in ("not available", "n/a", "tbd", "placeholder")), line


def test_unknown_kind_docs_have_the_value_line_and_no_placeholder(agent_ns):
    """REQ-753: the docs 'about' lines of a use case with no kind carry its formula and never a blank or placeholder line."""
    _docs_ok(agent_ns)
    assert agent_ns["inspire_kind_about"](dict(ODD)) == [], "no deep value and no kind: no line at all, not a placeholder"


def test_unknown_kind_docs_guard_catches_a_placeholder(agent_ns):
    real = agent_ns["inspire_deep_value_line"]
    agent_ns["inspire_deep_value_line"] = lambda uc: "not available"
    try:
        try:
            _docs_ok(agent_ns)
        except AssertionError:
            return
        raise AssertionError("a placeholder value line went unnoticed")
    finally:
        agent_ns["inspire_deep_value_line"] = real
