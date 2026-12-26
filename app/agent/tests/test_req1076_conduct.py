import pathlib
import sys

sys.path.insert(0, str(pathlib.Path(__file__).resolve().parents[2] / "scripts"))
import conduct_check as C

def test_beat_check():
    good = {"now": 100, "last_beat": 95, "beat_builders": ["b1"], "close_deadline": 120, "closes": []}
    assert C.CHECKS["beat_check"]([], good) == []
    stale = dict(good, now=130, last_beat=46, beat_builders=[], closes=[{"sha": "a", "on_dev": True}])
    out = C.CHECKS["beat_check"]([], stale)
    assert out == ["beat 84 min stale", "beat names no builders", "1 of 2 closes with a SHA on dev"]
