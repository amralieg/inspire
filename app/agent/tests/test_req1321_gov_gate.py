import pathlib
import sys

sys.path.insert(0, str(pathlib.Path(__file__).resolve().parents[2] / "scripts"))
import gov_gates as G


def test_refill_and_stale():
    assert G.refill_count(11) == 3
    assert G.refill_count(14) == 0
    assert G.refill_count(20) == 0
    assert G.stale_state_files({"a": 0, "b": 90}, 100, 50) == ["a"]
