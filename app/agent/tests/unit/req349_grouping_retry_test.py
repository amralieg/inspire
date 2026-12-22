GROUPING = {"columns": ["product", "paymentMethod"], "one_model": False, "chosen_by": "person"}
MOVED = ["the grouping from paymentMethod to all"]


def test_a_moved_grouping_is_sent_back_with_the_grouping_to_keep(agent_ns):
    text = agent_ns["implement_choice_retry"](GROUPING, MOVED)
    assert "keeping the grouping by product, paymentMethod" in text
    assert "the grouping from paymentMethod to all" in text
    assert text.startswith("\n\ngo/inspire checked")


def test_the_last_round_still_refuses_naming_the_grouping(agent_ns):
    text = agent_ns["implement_choice_refusal"](GROUPING, MOVED)
    assert text.startswith("could not group by product, paymentMethod")
