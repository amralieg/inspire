import _agentload

NS = _agentload.load_agent_namespace()


def test_the_named_table_is_never_cut():
    prefix = "the v2 Genie Agent no longer passes its checks against the current tables: "
    clauses = ["an example SQL of the Genie Agent reads a column that is gone " + "x" * 1450,
               "the Genie Agent uses table main.sales.orders_archive, which is outside this use case"]
    text = NS["implement_whole_clauses"](prefix, "; ".join(clauses))
    assert "main.sales.orders_archive" in text
    assert text.startswith(prefix)


def test_past_the_cap_whole_clauses_are_kept_and_the_rest_counted():
    clauses = [f"the Genie Agent uses table main.s.t{i}, which is outside this use case" for i in range(60)]
    text = NS["implement_whole_clauses"]("p: ", "; ".join(clauses))
    assert len(text) <= 1500 + 40
    assert text.endswith("more checks")
    kept = text[3:].split("; ")[:-1]
    assert all(k in clauses for k in kept)
