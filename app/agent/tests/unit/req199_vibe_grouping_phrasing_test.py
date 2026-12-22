import pytest

from v143_vibes_test import _locked
from v152_mvp_vibe_test import _llm, _vibe

PLANNED = "paymentMethod"


@pytest.mark.parametrize("text,expected", [
    ("Set the grouping to all.", "all"),
    ("Change the grouping to region.", "region"),
    ("Switch grouping to paymentMethod, product.", "paymentMethod, product"),
    ("Grouping set to region.", "region"),
    ("Grouping is none.", "all"),
    ("Make the grouping to none for this use case.", "all"),
    ("The grouping is region for this use case.", "region"),
    ("Set grouping to region and product.", "region, product"),
    ("Set the grouping to region, product and store.", "region, product, store"),
    ("Set grouping to region and show a chart.", "region"),
], ids=["set_all", "change_region", "switch_two", "set_to_leading", "is_none", "make_none", "is_col_then_words", "set_two_and", "set_three", "and_verb"])
def test_every_way_a_vibe_names_the_grouping_reaches_the_router_and_the_widget_default(agent_ns, text, expected):
    assert agent_ns["implement_vibe_grouping"]([text]) == [expected]
    inst, previous = _locked(agent_ns)
    _llm(inst, {"notebook": text.rstrip(".")})
    spec = dict(agent_ns["validate_implement_spec"](_vibe(previous, text))[0], config={"widgets": {"group_by": PLANNED}})
    routed, _state, _changed = inst._implement_route_vibe((5150, "N06-U02", 3), spec, {"checklist": []}, False)
    assert routed["config"]["widgets"]["group_by"] == expected


@pytest.mark.parametrize("text", [
    "Add a note about grouping to the dashboard.",
    "Use a chart with grouping to show trend by region.",
    "The grouping is shown on top.",
    "The grouping is shown.",
    "The grouping is hidden.",
], ids=["note", "chart", "shown_words", "shown", "hidden"])
def test_a_vibe_that_only_mentions_grouping_names_none_must_exclude(agent_ns, text):
    assert agent_ns["implement_vibe_grouping"]([text]) == []
