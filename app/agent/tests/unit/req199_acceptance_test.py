import os

import _agentload
from rc2_vibe_grouping_status_test import GLOBAL, PLANNED, _grouped
from v143_vibes_test import _locked
from v152_mvp_vibe_test import _llm

SHIPPED = os.path.join(_agentload.ROOT, "agent", "inspire_generate.ipynb")
_NS = {}


def _shipped():
    if "ns" not in _NS:
        try:
            _NS["ns"] = _agentload.fresh_agent_namespace(SHIPPED)
        except RuntimeError as error:
            raise AssertionError(f"the shipped Implement notebook never applies the rebuild vibe's Grouping: {error}")
    return _NS["ns"]


def _rebuilt(ns, vibe):
    inst, previous = _locked(ns)
    _llm(inst, {"notebook": vibe})
    spec = ns["validate_implement_spec"](_grouped(previous, vibe))[0]
    routed, _state, _changed = inst._implement_route_vibe((5150, "N06-U02", 3), spec, {"checklist": []}, False)
    return routed["config"]["widgets"]["group_by"]


def test_a_rebuild_vibe_naming_global_grouping_makes_the_grouping_control_default_to_all():
    ns = _shipped()
    group_by = _rebuilt(ns, GLOBAL)
    assert group_by == "all", f"the vibe {GLOBAL!r} was not applied: the grouping control still defaults to {group_by}"
    grouping = ns["implement_grouping_plan"]("", [], group_by)
    assert grouping["default"] == "all" and grouping["chosen_by"] == "person", grouping


def test_a_rebuild_vibe_that_names_no_grouping_keeps_the_planned_grouping():
    assert _rebuilt(_shipped(), "Put the riskiest customers first.") == PLANNED
