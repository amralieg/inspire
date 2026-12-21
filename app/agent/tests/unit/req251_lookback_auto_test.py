"""REQ-251: a widget range 'at least 1 or auto' (lookback_days) was unreadable for 3 rounds; normalize reads it as the range (or any value for 'auto')."""
import pytest
from v120_artifacts_support import make_inspire  # noqa: F401


@pytest.mark.parametrize("allowed", ["at least 1 or auto", "at least 1, or auto"])
def test_at_least_n_or_auto_range_is_read_not_sent_back(agent_ns, allowed):
    """Must-keep: with default 'auto' the range reads as any value; with a number it keeps 'at least 1'; neither sends the range back."""
    auto = {"name": "lookback_days", "default": "auto", "allowed": allowed, "type": "text"}
    num = {"name": "lookback_days", "default": "30", "allowed": allowed, "type": "text"}
    assert agent_ns["normalize_genie_fill_widgets"]({"widgets": [auto]}, []) == []
    assert agent_ns["normalize_genie_fill_widgets"]({"widgets": [num]}, []) == []
    assert auto["allowed"] == ""
    assert num["allowed"] == "at least 1"
    assert agent_ns["genie_widget_value_problem"]("lookback_days", "0", num["allowed"])


def test_a_closed_range_with_an_alternative_is_still_sent_back(agent_ns):
    """Must-fail: an unreadable closed range ('0 to 1, or empty') is refused with a problem, not silently accepted."""
    w = {"name": "lookback_days", "default": "0.5", "allowed": "0 to 1, or empty", "type": "text"}
    assert agent_ns["normalize_genie_fill_widgets"]({"widgets": [w]}, [])
