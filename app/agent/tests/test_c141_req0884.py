import importlib.util
import json
import pathlib

SPEC = importlib.util.spec_from_file_location("conduct_check", pathlib.Path(__file__).resolve().parents[2] / "scripts" / "conduct_check.py")
cc = importlib.util.module_from_spec(SPEC)
SPEC.loader.exec_module(cc)


def test_a_rolled_over_predecessor_must_stay_open_and_idle():
    assert cc.predecessor_kept({"sessions": [{"id": "C69", "rolled_over": True, "closed": True}]}) == ["rolled-over predecessor C69 was closed"]
    assert cc.predecessor_kept({"sessions": [{"id": "C69", "rolled_over": True}, {"id": "w", "closed": True}]}) == []


def test_an_idle_rolled_over_predecessor_is_not_flagged_for_closing():
    assert cc.fleet_rules({"sessions": [{"id": "C69", "state": "idle", "idle_min": 600, "rolled_over": True}]}) == []
