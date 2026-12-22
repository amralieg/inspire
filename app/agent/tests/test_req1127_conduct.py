import pathlib
import sys

sys.path.insert(0, str(pathlib.Path(__file__).resolve().parents[2] / "scripts"))
import conduct_check as C

def test_stallcheck():
    ok = {"runs": [{"id": "r", "state": "INTERNAL_ERROR", "resubmitted": True}], "sessions": [{"id": "s", "stalled": True, "archived": True}], "watcher_live": True}
    assert C.check("stallcheck", ok) == []
    bad = {"runs": [{"id": "r", "state": "INTERNAL_ERROR"}], "sessions": [{"id": "s", "stalled": True}]}
    assert C.check("stallcheck", bad) == ["r INTERNAL_ERROR not resubmitted", "s stalled, not archived", "watcher not live"]
