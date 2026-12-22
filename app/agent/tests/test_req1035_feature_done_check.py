import pathlib
import sys

sys.path.insert(0, str(pathlib.Path(__file__).resolve().parents[2] / "scripts"))
import feature_done_check  # noqa: E402

A = "| REQ-1 | d | ask | OPEN | x |\n| REQ-2 | d | ask | DONE | x |\n"
B = "| REQ-1 | d | ask | DONE | x |\n| REQ-2 | d | ask | DONE | x |\n"


def test_no_new_done_flagged_and_new_done_listed():
    assert feature_done_check.new_done(A, A) == []
    assert feature_done_check.new_done(A, B) == ["REQ-1"]
