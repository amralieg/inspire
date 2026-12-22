"""REQ-199 (PRESENT): a vibe that names the Grouping ("Use Global grouping: fit one model for all groups") wins over the planned Grouping.

must-keep: on the real notebook code, the vibe router sets the planned Grouping to the one the vibe names and the widget default follows.
must-fail: a stub namespace whose implement_vibe_grouping misses the vibe leaves the planned Grouping (the REQ-199 defect), so the
plan-from-vibe step below gives the wrong default; the same step on the real namespace gives the vibe's Grouping."""
from rc2_vibe_grouping_status_test import GLOBAL, PLANNED, _grouped, _llm, _locked


def _plan(ns, text):
    """The two steps the vibe router runs on a spec: read the Grouping the vibe names, then make it the planned one."""
    spec = {"config": {"widgets": {"group_by": PLANNED}}}
    named = ns["implement_vibe_grouping"]([text])
    return ns["implement_apply_vibe_grouping"](spec, named[0])["config"]["widgets"]["group_by"] if named else PLANNED


def test_req199_must_keep_the_real_router_plans_the_grouping_the_vibe_names(agent_ns):
    inst, previous = _locked(agent_ns)
    _llm(inst, {"notebook": GLOBAL})
    spec = agent_ns["validate_implement_spec"](_grouped(previous, GLOBAL))[0]
    routed, _state, _changed = inst._implement_route_vibe((5150, "N06-U02", 3), spec, {"checklist": []}, False)
    assert routed["config"]["widgets"]["group_by"] == "all"
    assert _plan(agent_ns, GLOBAL) == "all"


def test_req199_must_fail_a_stub_that_misses_the_vibe_keeps_the_planned_grouping(agent_ns):
    stub = dict(agent_ns, implement_vibe_grouping=lambda asks: [])
    assert _plan(stub, GLOBAL) == PLANNED, "the planted stub is the REQ-199 defect: the vibe is ignored"
    assert _plan(stub, GLOBAL) != _plan(agent_ns, GLOBAL), "the check can tell the stub from the real code"
