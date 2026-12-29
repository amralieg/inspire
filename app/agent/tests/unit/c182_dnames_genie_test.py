QUALIFIED = "main.sales.orders__rollup"


def test_genie_facing_gate_feedback_keeps_exact_names_and_wording_while_the_person_copy_keeps_the_qualified_name(agent_ns):
    feedback = f"Fix {QUALIFIED}__v6 and result__price_tests: column __constraints is missing; companion tables stay"
    gate = agent_ns["implement_gate"]("notebook", [f"{QUALIFIED}__v6 has no rows"], feedback, "gate", "failed")
    assert gate["feedback"] == feedback
    assert gate["problems"] == [f"{QUALIFIED}__v6 has no rows"]
    out = agent_ns["implement_gated_outcome"]({}, [gate], 2)
    assert out["gate_problems"] == [f"{QUALIFIED}__v6 has no rows"], "the verdict kept for Genie is the raw text"
    person = agent_ns["implement_plain_change_text"]("; ".join(out["gate_problems"]))
    assert QUALIFIED in person and "__v6" not in person


def test_person_copy_of_a_gate_problem_never_shortens_a_qualified_name_but_rewrites_bare_tokens(agent_ns):
    person = agent_ns["implement_plain_change_text"](f"{QUALIFIED} lost result__price_tests and __constraints")
    assert QUALIFIED in person
    assert "price tests" in person and "constraints" in person and "result__" not in person
