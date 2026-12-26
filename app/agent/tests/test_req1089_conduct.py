import pathlib
import sys

sys.path.insert(0, str(pathlib.Path(__file__).resolve().parents[2] / "scripts"))
import conduct_check as C

def test_stall_check():
    ok = {"now": 100, "walkers": [{"id": "w", "last_output": 95}], "idle_slots": 0, "merge_deadline": 120, "verified_merged": False}
    assert C.CHECKS["stall_check"]([], ok) == []
    bad = {"now": 130, "walkers": [{"id": "w", "last_output": 119}], "idle_slots": 2, "merge_deadline": 120}
    assert C.CHECKS["stall_check"]([], bad) == ["w silent 11 min, terminate and relaunch", "2 idle slots, refill",
                                           "no verified feature merged by the deadline"]
