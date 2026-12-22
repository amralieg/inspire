"""REQ-331: a repair that moves the chosen scope or measure is refused naming that choice, not the thresholds."""
GROUPING = {"columns": ["transaction_type"], "one_model": False, "chosen_by": "person", "default": "transaction_type"}
CORE = [{"name": "run_scope", "default": "recent"}, {"name": "currency", "default": "EUR"}]
FIRST_RUN = {"chosen": {"scope": "recent", "days": 30}}


def filled(name, value):
    return {"status": "built", "changes": [], "widgets": [{"name": name, "default": value}]}


def refusal(agent_ns, name, value):
    pinned = agent_ns["implement_choice_pinned"](CORE, FIRST_RUN, None, GROUPING)
    moved = agent_ns["implement_choice_changes"]([filled(name, value)], pinned)
    assert moved, (name, pinned)
    return moved, agent_ns["implement_choice_refusal"](GROUPING, moved)


def test_a_scope_swap_is_refused_naming_the_scope_not_the_thresholds(agent_ns):
    moved, text = refusal(agent_ns, "run_scope", "all")
    assert moved == ["the scope from recent to all"], moved
    assert text.startswith("could not keep the scope you chose: a repair tried to change it"), text
    assert "thresholds" not in text and "change the scope on the Run page" in text, text


def test_a_measure_swap_is_refused_naming_the_measure_not_the_thresholds(agent_ns):
    moved, text = refusal(agent_ns, "currency", "USD")
    assert text.startswith("could not keep the measure you chose: a repair tried to change it"), text
    assert "thresholds" not in text and "change the measure on the Run page" in text, text


def test_a_grouping_swap_still_names_the_grouping(agent_ns):
    text = agent_ns["implement_choice_refusal"](GROUPING, ["the grouping from transaction_type to all", "the scope from recent to all"])
    assert text.startswith("could not group by transaction_type: a repair tried to change it"), text
