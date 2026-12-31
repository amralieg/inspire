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


def test_discovery_run_calls_the_shortlist_deep_value():
    """REQ-753: the value call is wired into the discover run, after the candidate gates, so a use case the AI has never seen still leaves with a formula."""
    import ast
    from _agentload import agent_ast
    run_core = next(f for c in ast.walk(agent_ast()) if isinstance(c, ast.ClassDef) and c.name == "DatabricksInspire"
                    for f in c.body if isinstance(f, ast.FunctionDef) and f.name == "_run_core")
    calls = [n.func.attr for n in ast.walk(run_core) if isinstance(n, ast.Call) and isinstance(n.func, ast.Attribute)]
    assert "_deep_value_shortlist" in calls, "_run_core never runs the deep value for the shortlist"
    assert calls.index("_run_candidate_stages") < calls.index("_deep_value_shortlist")


def test_deep_value_prompt_asks_for_plain_sentences_written_to_20_words(agent_ns):
    """REQ-1540: the formula is written for a business reader, in complete sentences of at most 20 words, never cut."""
    seen = []

    def call(**kw):
        seen.append(kw["prompt"])
        return json.dumps(DEEP)
    agent_ns["inspire_deep_value"](dict(ODD), call)
    assert seen and "at most 20 words" in seen[0] and "plain" in seen[0] and "NPV" in seen[0]


def test_deep_value_prompt_is_a_shipped_template_every_registry_can_name(agent_ns):
    templates = agent_ns["PROMPT_TEMPLATES"]
    assert "deep_value" in templates and "deep_value" not in agent_ns["INLINE_PROMPT_NAMES"]
    assert "deep_value" in agent_ns["PROMPT_STORY_TITLES"] and "deep_value" in agent_ns["PROMPT_STORY_STARTED_MESSAGES"]
    seen = {}
    agent_ns["inspire_deep_value"](dict(ODD), lambda **kw: seen.update(kw) or DEEP)
    assert seen["prompt_name"] == "deep_value" and seen["prompt"].startswith(templates["deep_value"])
