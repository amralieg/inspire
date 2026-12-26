from f12_genie_answer_test import GENIE_COLUMNS, GENIE_ROWS_2, shell_agent

GENIE = [{"sql": "SELECT 1", "rows": GENIE_ROWS_2, "columns": GENIE_COLUMNS}]
RELAY = "Asked Genie: For franchises F-101, what is the gap to the peer median per product?"


def test_the_relay_wording_of_a_genie_step_never_opens_the_answer_text():
    out = shell_agent.finish_text(f"{RELAY}\n\nProduct A is furthest below the peer median.", "Gap?", genie=GENIE)
    assert "Asked Genie" not in out and "Product A is furthest below" in out, out


def test_a_three_column_table_over_the_genie_products_under_wrong_headers_is_dropped():
    text = ("Gaps.\n\n| Product | Franchise | Gap |\n|---|---|---|\n| Product A | $3.00 | -$15.38 |\n| Product B | $3.00 | -$5.03 |")
    assert "| Product |" not in shell_agent.finish_text(text, "Gap?", genie=GENIE)


def test_a_pivot_over_other_keys_is_kept_must_exclude():
    pivot = "Gap by month.\n\n| Month | Product A | Product B |\n|---|---|---|\n| Jan | -4 | -2 |\n| Feb | -11 | -3 |"
    assert "| Month |" in shell_agent.finish_text(pivot, "Gap?", genie=GENIE)


def test_the_step_log_keeps_its_own_relay_wording_must_exclude():
    assert shell_agent.tool_step("ask_genie", {"question": "How many?"}, {}).startswith("Asked Genie: How many")
