import os
import sys

sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "..", "agent", "app_shell", "server"))
import focus_spec


def test_filter_clauses_must_parse_and_name_a_known_column():
    cols = {"rank": "number"}
    assert focus_spec.filter_errors("rank > 3 AND status = 'open'", cols) == []
    assert focus_spec.filter_errors("rank >> 3", cols)[0][0] == "filter_clause"
    assert focus_spec.filter_errors("ghost = 'x'", cols)[0][0] == "unknown_column"
