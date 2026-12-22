"""REQ-400: the q value a run wrote is found whatever the case of its column, and an empty (NaN) value is never shown."""
import os
import sys

SERVER = os.path.join(os.path.dirname(__file__), "..", "..", "agent", "app_shell", "server")
if SERVER not in sys.path:
    sys.path.insert(0, SERVER)

import shell_core  # noqa: E402


def test_a_q_value_column_is_found_in_any_case_and_a_nan_is_skipped():
    assert shell_core.q_value_text({"Q_VALUE": 0.004}) == "q value 0.004"
    assert shell_core.q_value_text({"q_value": float("nan"), "p_value": 0.2}) == "p value 0.2"
    assert shell_core.q_value_text({"q_value": 0.004}) == "q value 0.004"
    assert shell_core.q_value_text({"score": 4.79}) == ""
