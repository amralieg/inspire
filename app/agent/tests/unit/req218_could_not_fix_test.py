"""REQ-218: "Could not fix" is a closed outcome with its own kind, never counted as open work and never relabelled.
The check runs on a planted status table that leaves it open (caught) and on the real shell_facts table (kept)."""
import os
import sys

sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "..", "agent", "app_shell", "server"))
import shell_facts  # noqa: E402


def status_violations(kinds, labels, name="Could not fix"):
    found = []
    if kinds.get(name) != "could_not":
        found.append(f"{name} is {kinds.get(name)}")
    if labels.get(name, name) != name:
        found.append("relabelled")
    return found


def test_planted_table_that_leaves_could_not_fix_open_is_caught():
    assert status_violations({"Could not fix": "open"}, {}) == ["Could not fix is open"]


def test_real_table_keeps_could_not_fix_a_closed_kind_with_its_own_wording():
    assert shell_facts.COULD_NOT == "Could not fix"
    assert status_violations(shell_facts.STATUS_KINDS, shell_facts.STATUS_LABELS) == []
