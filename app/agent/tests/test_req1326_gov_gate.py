import pathlib
import sys

sys.path.insert(0, str(pathlib.Path(__file__).resolve().parents[2] / "scripts"))
import gov_gates as G


def test_slots_and_report():
    out = G.slots_and_report(0, 3, {"merge8 CI"}, ["merge8 CI", "fixmerge6"])
    assert out == {"start": 3, "missing": ["fixmerge6"]}
    assert G.slots_and_report(5, 3, set(), [])["start"] == 0
