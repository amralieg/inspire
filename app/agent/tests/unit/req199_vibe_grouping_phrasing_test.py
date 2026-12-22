import pytest

from v143_vibes_test import _locked
from v152_mvp_vibe_test import _llm, _vibe

PLANNED = "paymentMethod"
COLUMNS = ["paymentMethod", "product", "region", "store", "speed"]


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
    ("The grouping is speed.", "speed"),
    ("Grouping is speed for this use case.", "speed"),
    ("Set grouping to Region and SPEED.", "region, speed"),
    ("Set grouping to region and product and store.", "region, product, store"),
], ids=["set_all", "change_region", "switch_two", "set_to_leading", "is_none", "make_none", "is_col_then_words", "set_two_and", "set_three", "and_verb",
        "is_speed", "is_speed_words", "case_of_run", "and_three"])
def test_every_way_a_vibe_names_the_grouping_reaches_the_router_and_the_widget_default(agent_ns, text, expected):
    assert agent_ns["implement_vibe_grouping"]([text], COLUMNS) == [expected]
    inst, previous = _locked(agent_ns)
    _llm(inst, {"notebook": text.rstrip(".")})
    spec = dict(agent_ns["validate_implement_spec"](_vibe(previous, text))[0], config={"widgets": {"group_by": PLANNED}})
    routed, _state, _changed = inst._implement_route_vibe((5150, "N06-U02", 3), spec, {"checklist": []}, False, COLUMNS)
    assert routed["config"]["widgets"]["group_by"] == expected


@pytest.mark.parametrize("text", [
    "Add a note about grouping to the dashboard.",
    "Use a chart with grouping to show trend by region.",
    "The grouping is shown on top.",
    "The grouping is shown.",
    "The grouping is hidden.",
    "The grouping is visible.",
    "The grouping is wrong.",
    "The grouping is not shown.",
    "The grouping is missing.",
    "The grouping is not region.",
    "Set grouping to colour.",
], ids=["note", "chart", "shown_words", "shown", "hidden", "visible", "wrong", "not_shown", "missing", "not_column", "not_a_run_column"])
def test_a_vibe_that_only_mentions_grouping_names_none_must_exclude(agent_ns, text):
    assert agent_ns["implement_vibe_grouping"]([text], COLUMNS) == []


def test_a_named_column_the_run_does_not_hold_is_not_a_grouping_must_exclude(agent_ns):
    assert agent_ns["implement_vibe_grouping"](["Set grouping to speed."], ["region"]) == []
    assert agent_ns["implement_vibe_grouping"](["Set grouping to region and speed."], ["region"]) == ["region"]


def test_a_rebuild_keeps_the_planned_grouping_when_the_vibe_only_mentions_it(agent_ns):
    previous = {"config": {"widgets": {"group_by": PLANNED}}}
    for text, held in (("The grouping is not shown.", PLANNED), ("The grouping is speed.", "")):
        spec = {"config": {"widgets": {}}, "vibes": [text]}
        assert agent_ns["implement_grouping_of"](agent_ns["implement_keep_grouping"](previous, spec, COLUMNS)) == held


def test_the_build_matches_the_vibe_against_the_columns_of_the_tables_it_reads(agent_ns):
    inst, previous = _locked(agent_ns)
    inst._implement_use_case_row = lambda session, uc_id: {"uc": uc_id}
    inst._row_to_uc = lambda row: dict(row)
    inst._genie_involved_tables = lambda use_case: ["c.s.orders"]
    inst._implement_uc_columns = lambda table: [{"column_name": name} for name in COLUMNS] if table == "c.s.orders" else []
    spec = dict(previous, vibes="The grouping is speed.")
    assert inst._implement_vibe_columns((5150, "N06-U02", 3), spec, {}) == COLUMNS
    assert inst._implement_vibe_columns((5150, "N06-U02", 3), dict(previous, vibes=""), {}) == []
