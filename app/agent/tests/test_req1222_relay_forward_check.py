import pathlib
import sys

sys.path.insert(0, str(pathlib.Path(__file__).resolve().parents[2] / "scripts"))
import relay_forward_check  # noqa: E402


def test_blocked_items_without_forward_flagged_and_forwarded_kept():
    rs = [{"name": "a", "blocked": ["REQ-585"]}, {"name": "b", "blocked": ["REQ-620"], "forwarded_to": "C82"}, {"name": "c", "blocked": []}]
    assert relay_forward_check.unforwarded(rs) == ["a: 1 BLOCKED items not forwarded"]
