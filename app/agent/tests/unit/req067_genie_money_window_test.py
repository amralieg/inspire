def test_genie_money_answer_uses_the_apps_configured_window_and_names_it(agent_ns):
    rule = agent_ns["genie_value_at_stake_rule"]("predicted")
    assert "counts only its last N closed periods, N replaces 12 and the answer names it, so the figure equals the App's" in rule


def test_genie_money_answer_keeps_currencies_apart_and_states_the_left_out_line(agent_ns):
    rule = agent_ns["genie_value_at_stake_rule"]("predicted")
    assert "Amounts in different currencies are never added together" in rule
    assert "how many rows without a date and from the running month were left out" in rule
