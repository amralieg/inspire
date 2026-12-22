import pathlib
import sys

sys.path.insert(0, str(pathlib.Path(__file__).resolve().parents[2] / "scripts"))
import conduct_check as C

def test_walk_report():
    ok = {"steps": {"W01": {"desktop": "PASS", "laptop": "PASS"}}}
    assert C.check("walk_report", ok) == []
    bad = {"steps": {"W05": {"desktop": "FAIL"}, "W01": {"desktop": "PASS", "laptop": "PASS"}}}
    assert C.check("walk_report", bad) == ["W05 desktop FAIL", "W05 laptop NOT_RUN"]
