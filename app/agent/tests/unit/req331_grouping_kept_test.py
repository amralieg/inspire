"""REQ-331: after a helper failure the Genie repair round must not swap the person's chosen Grouping for Global grouping.

Live shape (W2-C, rc7): the person chose Grouping `transaction_type`; Genie wrote the group_by default `all` (Global grouping), and
the build then reported one group. The planned default is written back before the guard reads the fill; a swap that cannot be put
back is refused with the real reason, never built as one group."""
GROUPING = {"columns": ["transaction_type"], "one_model": False, "chosen_by": "person", "default": "transaction_type"}
CORE = [{"name": "group_by", "default": "transaction_type", "allowed": "transaction_type"}]
DROPDOWN = 'dbutils.widgets.dropdown("group_by", "all", ["all", "transaction_type"], "Grouping")'


def swapped():
    return {"status": "built", "changes": [], "widgets": [
        {"name": "group_by", "default": "all", "type": "dropdown", "choices": ["all", "transaction_type"]}]}


def test_a_swap_to_global_grouping_is_put_back_and_the_guard_then_sees_no_change(agent_ns):
    pinned = agent_ns["implement_choice_pinned"](CORE, None, None, GROUPING)
    assert agent_ns["implement_choice_changes"]([swapped()], pinned) == ["the grouping from transaction_type to all"]
    fixes = agent_ns["implement_widget_default_fixes"](swapped(), CORE, pinned)
    assert [(w["name"], held, want) for w, held, want in fixes] == [("group_by", "all", "transaction_type")], fixes
    cells = [{"cell_type": "code", "source": [DROPDOWN + "\n"], "metadata": {}, "outputs": [], "execution_count": None}]
    assert agent_ns["implement_widget_default_patch"](cells, "group_by", "all", "transaction_type")
    assert 'dropdown("group_by", "transaction_type"' in "".join(cells[0]["source"])
    restored = swapped()
    restored["widgets"][0]["default"] = "transaction_type"
    assert agent_ns["implement_choice_changes"]([restored], pinned) == []


def test_a_swap_that_cannot_be_put_back_is_refused_naming_the_grouping_not_built_as_one_group(agent_ns):
    pinned = agent_ns["implement_choice_pinned"](CORE, None, None, GROUPING)
    moved = agent_ns["implement_choice_changes"]([swapped()], pinned)
    text = agent_ns["implement_choice_refusal"](GROUPING, moved)
    assert text.startswith("could not group by transaction_type: a repair tried to change it"), text
    assert "the grouping from transaction_type to all" in text and text.endswith("change the grouping on the Run page"), text
