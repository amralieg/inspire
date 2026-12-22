QUALIFIED = "main.sales.orders__rollup"


def _shortened(text):
    return text.replace("main.sales.", "")


def test_d_names_must_fail_a_stub_that_shortens_a_qualified_name_is_caught():
    assert QUALIFIED not in _shortened(f"Genie read {QUALIFIED} instead of main.sales.orders")


def test_d_names_must_keep_the_real_sanitizer_keeps_qualified_names_and_rewrites_bare_tokens(agent_ns):
    plain = agent_ns["implement_plain_change_text"](f"Read {QUALIFIED} and main.sales.orders; skip result__price_tests and __constraints")
    assert QUALIFIED in plain and "main.sales.orders" in plain
    assert "price tests" in plain and "__" not in plain.replace(QUALIFIED, "")
