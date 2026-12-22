"""REQ-210 (PRESENT): published Genie / App page / dashboard output never names the __candidate view.
Must-keep: the real _implement_live_names rewrites every output. Must-fail: a stub that returns its input unchanged (the
pre-fix behaviour) is caught by the same check."""
import json

from req210_candidate_leak_test import CANDIDATE, _obj


def _outputs(agent_ns):
    ref = ".".join(agent_ns["inspire_quote_identifier"](p) for p in CANDIDATE.split("."))
    return {
        "genie": {"data_sources": {"tables": [{"identifier": CANDIDATE}]}, "instructions": {"text": [f"Use {CANDIDATE}"]}},
        "page": {"id": "n05_u02", "datasets": [{"name": "kpi", "sql": f"SELECT SUM(amount) FROM {ref}"}]},
        "dashboard": {"datasets": [{"name": "kpi", "query": f"SELECT amount FROM {ref}"}]},
    }


def _leaking(agent_ns, obj):
    context = {"uc_id": "N05-U02", "use_case": {"No": "N05-U02"}}
    return [n for n, v in _outputs(agent_ns).items() if "__candidate" in json.dumps(obj._implement_live_names(context, v))]


def test_req210_real_code_leaks_nothing(agent_ns):
    assert _leaking(agent_ns, _obj(agent_ns)) == []


def test_req210_planted_identity_rewriter_is_caught(agent_ns):
    obj = _obj(agent_ns)
    obj._implement_live_names = lambda context, value: value  # stub with the behaviour broken
    assert _leaking(agent_ns, obj) == ["genie", "page", "dashboard"]
