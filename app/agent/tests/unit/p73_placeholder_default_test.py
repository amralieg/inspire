import copy

PLACEHOLDER = "a data value"
CORE = [{"name": "group_by", "type": "text", "default": "all", "allowed": "all or column names", "label": "Data groups"},
        {"name": "k_max", "type": "text", "default": "", "allowed": "whole number, 1 to 10", "label": "Clusters"}]


def _fill(widgets):
    return {"widgets": copy.deepcopy(widgets), "summary": "built"}


def test_a_placeholder_default_never_reaches_a_widget(agent_ns):
    """Must-exclude: Genie's fill never leaves the redacted placeholder as a widget default, so the notebook never runs with it (REQ-263, REQ-251)."""
    fill = _fill([{"name": "group_by", "type": "text", "default": PLACEHOLDER, "allowed": "all or column names", "label": "Data groups"},
                  {"name": "k_max", "type": "text", "default": PLACEHOLDER, "allowed": "whole number, 1 to 10", "label": "Clusters"}])
    agent_ns["normalize_genie_fill_widgets"](fill, CORE)
    defaults = {w["name"]: w["default"] for w in fill["widgets"]}
    assert all(PLACEHOLDER not in str(value) for value in defaults.values()), defaults
    assert defaults == {"group_by": "all", "k_max": "1"}, defaults


def test_whole_data_runs_with_group_by_all(agent_ns):
    """Whole data is group_by='all' when no plan names a Grouping, and never the placeholder."""
    assert agent_ns["implement_placeholder_default"]("group_by", None, "") == "all"
    assert agent_ns["implement_placeholder_default"]("group_by", PLACEHOLDER, "") == "all"
    fill = _fill([{"name": "group_by", "type": "text", "default": PLACEHOLDER, "allowed": "", "label": "Data groups"}])
    agent_ns["normalize_genie_fill_widgets"](fill, [])
    assert fill["widgets"][0]["default"] == "all"


def test_a_real_chosen_column_and_a_real_number_pass_through(agent_ns):
    """Must-keep: a real Grouping column and an in-range number are not rewritten."""
    fill = _fill([{"name": "group_by", "type": "text", "default": "region", "allowed": "all or column names", "label": "Data groups"},
                  {"name": "k_max", "type": "text", "default": "5", "allowed": "whole number, 1 to 10", "label": "Clusters"}])
    agent_ns["normalize_genie_fill_widgets"](fill, CORE)
    assert {w["name"]: w["default"] for w in fill["widgets"]} == {"group_by": "region", "k_max": "5"}


def test_the_stop_feedback_names_the_hidden_value_instead_of_quoting_the_placeholder(agent_ns):
    """Fail-pre: the stop text Genie reads must not carry the placeholder as a quoted value."""
    reason = f"run_use_case() raised ValueError: group_by='{PLACEHOLDER}' is outside the allowed range: all"
    shown = agent_ns["implement_hidden_text"](reason)
    assert f"'{PLACEHOLDER}'" not in shown and PLACEHOLDER not in shown.replace("a value go/inspire hid", ""), shown
    assert "a value go/inspire hid (not a real value)" in shown and "allowed range: all" in shown
    assert agent_ns["implement_hidden_text"]("group_by='region' is outside the allowed range: all") == \
        "group_by='region' is outside the allowed range: all"


def test_a_planned_default_wins_over_the_placeholder_and_a_range_floor_is_the_fallback(agent_ns):
    """REQ-263, REQ-251: the planned Grouping is kept (not 'all'); with no plan a numeric widget takes its range's lowest value."""
    keep = agent_ns["implement_placeholder_default"]
    assert keep("group_by", "region", "") == "region"
    assert keep("k_max", "4", "whole number, 2 to 10") == "4"
    assert keep("k_max", PLACEHOLDER, "whole number, 2 to 10") == "2"
    assert keep("k_max", None, "at least 0.5") == "0.5"
    fill = _fill([{"name": "group_by", "type": "text", "default": PLACEHOLDER, "allowed": "", "label": "Data groups"}])
    agent_ns["normalize_genie_fill_widgets"](fill, [{"name": "group_by", "default": "region", "allowed": "all or column names"}])
    assert fill["widgets"][0]["default"] == "region"


def test_an_or_auto_alternative_on_a_numeric_range_is_read_not_repaired(agent_ns):
    """REQ-251: 'at least 1 or auto' (lookback_days) is read as 'at least 1', or as any value when the default is auto; it never loops the repair."""
    fill = _fill([{"name": "lookback_days", "type": "text", "default": "auto", "allowed": "at least 1 or auto", "label": "Lookback"},
                  {"name": "min_days", "type": "text", "default": "7", "allowed": "whole number, at least 1, or empty", "label": "Minimum"}])
    assert agent_ns["normalize_genie_fill_widgets"](fill, []) == []
    assert [w["allowed"] for w in fill["widgets"]] == ["", "whole number, at least 1"]
    fill = _fill([{"name": "lookback_days", "type": "text", "default": "30", "allowed": "at least 1 or auto", "label": "Lookback"}])
    assert agent_ns["normalize_genie_fill_widgets"](fill, []) == []
    assert fill["widgets"][0]["allowed"] == "at least 1"


def test_a_closed_range_with_an_or_empty_alternative_is_still_sent_back_not_read(agent_ns):
    """REQ-271: only a one-sided range ('at least 1 or auto') takes its alternative; '0 to 1, or empty' stays unreadable (rc3 and v230 honesty tests)."""
    fill = _fill([{"name": "max_supplier_shift", "type": "text", "default": "0.25", "allowed": "0 to 1, or empty", "label": "Shift"}])
    assert [p for p in agent_ns["normalize_genie_fill_widgets"](fill, []) if "widget max_supplier_shift has an allowed range" in p]
