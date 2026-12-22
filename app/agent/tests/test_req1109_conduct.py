import pathlib
import sys

sys.path.insert(0, str(pathlib.Path(__file__).resolve().parents[2] / "scripts"))
import conduct_check as C

def test_go_orders():
    ok = {"go_at": 0, "orders": [{"action": "relaunch", "done_at": 4}], "slots_filled": 4, "eta_claimed": True, "features_on_dev": 4}
    assert C.check("go_orders", ok) == []
    bad = {"go_at": 0, "orders": [{"action": "relaunch", "done_at": 9}, {"action": "close"}], "slots_filled": 2,
           "eta_claimed": True, "features_on_dev": 1}
    assert C.check("go_orders", bad) == ["relaunch not done within 5 min of GO", "close not done within 5 min of GO",
                                         "2 of 4 slots filled", "ETA claimed with 1 of 4 features on dev"]
