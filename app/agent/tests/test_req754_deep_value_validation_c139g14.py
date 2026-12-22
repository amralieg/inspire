"""REQ-754-c27: a shortlisted use case leaves discovery with a deep value (formula, inputs with a source, ramp, cost, low <= expected <= high),
never a single estimate figure. An answer that is not that is dropped, so the side panel never shows a figure without its working.

Runs inspire_deep_value (the validator in the value call) and _deep_value_shortlist with planted answers.
"""
import copy
import json
import types

from test_req753_754_deep_value import DEEP, ODD
from v120_artifacts_support import make_inspire


def _value(agent_ns, answer):
    return agent_ns["inspire_deep_value"](dict(ODD), lambda **kw: json.dumps(answer))


def _planted_bad_answers():
    bad = {}
    bad["single figure"] = {"expected": 65000}
    bad["range out of order"] = dict(DEEP, low=90000, high=30000)
    bad["no formula"] = dict(DEEP, formula="")
    bad["input without a source"] = dict(DEEP, inputs=[dict(DEEP["inputs"][0], source="")])
    bad["no ramp"] = dict(DEEP, ramp=[])
    bad["no inputs"] = dict(DEEP, inputs=[])
    return bad


def test_a_full_deep_value_is_kept_end_to_end(agent_ns):
    assert _value(agent_ns, DEEP) == DEEP
    worker = make_inspire(agent_ns, ai_agent=types.SimpleNamespace(_call_ai_query=lambda **kw: json.dumps(DEEP)))
    ucs = [copy.deepcopy(ODD)]
    agent_ns["DatabricksInspire"]._deep_value_shortlist(worker, ucs)
    assert ucs[0]["Deep Value"] == DEEP
    assert "tickets_per_year" in agent_ns["inspire_kind_lines"](ucs[0])["value_source"]


def test_an_answer_without_its_working_is_dropped(agent_ns):
    for name, answer in _planted_bad_answers().items():
        assert _value(agent_ns, answer) is None, f"{name} must not become a deep value"
    worker = make_inspire(agent_ns, ai_agent=types.SimpleNamespace(_call_ai_query=lambda **kw: json.dumps({"expected": 65000})))
    ucs = [copy.deepcopy(ODD)]
    agent_ns["DatabricksInspire"]._deep_value_shortlist(worker, ucs)
    assert "Deep Value" not in ucs[0]
