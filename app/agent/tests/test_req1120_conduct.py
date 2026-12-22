import pathlib
import sys

sys.path.insert(0, str(pathlib.Path(__file__).resolve().parents[2] / "scripts"))
import conduct_check as C

def test_ttfuc_rerun():
    assert C.check("ttfuc_rerun", {"state": "SUCCESS", "measured": 300}) == []
    assert C.check("ttfuc_rerun", {"state": "FAILED"}) == ["failed run has no rerun"]
    assert C.check("ttfuc_rerun", {"state": "SUCCESS", "measured": 400}) == ["TTFUC 400s is over the 345s baseline"]
