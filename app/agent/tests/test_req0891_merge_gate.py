import pathlib
import sys

sys.path.insert(0, str(pathlib.Path(__file__).resolve().parents[2] / "scripts"))
import merge_gate  # noqa: E402


def test_merge_only_on_green_and_names_sha():
    assert merge_gate.merge_decision("PASS", "abc") == {"merge": True, "sha": "abc"}
    assert merge_gate.merge_decision("PENDING", "abc")["merge"] is False
