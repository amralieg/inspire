"""REQ-373: a join the person drew twice (or from both sides) is one condition of the one joined dataset, never repeated."""
CHILD = ("main", "sales", "orders")
PARENT = ("main", "sales", "customers")


def _edge(a, ac, b, bc):
    return (*a, ac, *b, bc)


def test_the_same_join_drawn_twice_or_from_both_sides_is_one_condition(agent_ns):
    joins = [_edge(CHILD, "customer_id", PARENT, "id"), _edge(CHILD, "customer_id", PARENT, "id"), _edge(PARENT, "id", CHILD, "customer_id")]
    plan = agent_ns["joined_dataset_plan"](joins)
    assert plan["anchor"] == CHILD
    assert plan["steps"] == [(PARENT, [(CHILD, "customer_id", "id")])]


def test_two_different_column_pairs_stay_two_conditions(agent_ns):
    joins = [_edge(CHILD, "customer_id", PARENT, "id"), _edge(CHILD, "region", PARENT, "region")]
    plan = agent_ns["joined_dataset_plan"](joins)
    assert len(plan["steps"][0][1]) == 2
