"""REQ-251: page.json App-fit failed on a widget k_max whose default was the placeholder "a data value", which is not an allowed range form."""
import pytest
from v120_artifacts_support import make_inspire  # noqa: F401

PLACEHOLDER = "a data value"


def _widgets(k_min_default, k_max_default, k_max_first=False):
    ws = [{"name": "k_min", "default": k_min_default, "allowed": "whole number, 1 to 10", "type": "number"},
          {"name": "k_max", "default": k_max_default, "allowed": "whole number, at least k_min", "type": "number"}]
    return list(reversed(ws)) if k_max_first else ws


@pytest.mark.parametrize("k_max_first", [False, True])
@pytest.mark.parametrize("k_min_default,k_max_default", [("2", PLACEHOLDER), (PLACEHOLDER, "6"), (PLACEHOLDER, PLACEHOLDER)])
def test_a_placeholder_default_never_survives_next_to_a_bound_that_names_another_widget(agent_ns, k_min_default, k_max_default, k_max_first):
    """Fail-pre: a placeholder default on k_min or k_max (or the bound read before k_min was repaired) left 'at least a data value' or an empty
    bound, which no range form reads, so the App-fit refused page.json."""
    widgets = _widgets(k_min_default, k_max_default, k_max_first)
    problems = agent_ns["normalize_genie_fill_widgets"]({"widgets": widgets}, [])
    by = {w["name"]: w for w in widgets}
    assert problems == [], problems
    for w in widgets:
        assert PLACEHOLDER not in str(w["default"]) and PLACEHOLDER not in str(w["allowed"]), w
    assert agent_ns["genie_allowed_rule"](by["k_max"]["allowed"]) is not None or by["k_max"]["allowed"] == ""
    assert agent_ns["genie_widget_value_problem"]("k_max", by["k_max"]["default"], by["k_max"]["allowed"]) in (None, "", False)
