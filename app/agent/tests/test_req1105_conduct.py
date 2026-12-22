import pathlib
import sys

sys.path.insert(0, str(pathlib.Path(__file__).resolve().parents[2] / "scripts"))
import conduct_check as C

def test_walk_followups():
    runs = [{"id": "a", "state": "FAILED"}, {"id": "b", "state": "SUCCESS"}]
    assert C.check("walk_followups", {"runs": runs, "followups": {"a": "diagnose", "b": "read"}}) == []
    assert C.check("walk_followups", {"runs": runs, "followups": {"a": "read"}}) == [
        "a FAILED needs a diagnose follow-up", "b SUCCESS needs a read follow-up"]
