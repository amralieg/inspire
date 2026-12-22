import pathlib
import sys

sys.path.insert(0, str(pathlib.Path(__file__).resolve().parents[2] / "scripts"))
import dev_green_gate  # noqa: E402


def test_failing_suites_named_and_all_green_passes():
    assert dev_green_gate.reds({"backend": 1, "shell": 0, "frontend": 2}) == ["backend", "frontend"]
    assert dev_green_gate.reds({"backend": 0, "shell": 0}) == []
