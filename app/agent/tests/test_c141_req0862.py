import importlib.util
import json
import pathlib

SPEC = importlib.util.spec_from_file_location("conduct_check", pathlib.Path(__file__).resolve().parents[2] / "scripts" / "conduct_check.py")
cc = importlib.util.module_from_spec(SPEC)
SPEC.loader.exec_module(cc)


def test_idle_sessions_are_closed_builders_hit_target_and_plans_are_posted():
    beat = {"sessions": [{"id": "candwalk", "state": "idle", "idle_min": 39}, {"id": "b1", "role": "builder", "state": "live"}], "builders_target": 2, "fix_plans_due": [{"for": "docsinfo", "posted": False}]}
    got = cc.fleet_rules(beat)
    assert "session candwalk idle 39 min and not closed" in got
    assert "1 live builders, target 2" in got
    assert "fix plan for docsinfo not posted" in got
    fine = {"sessions": [{"id": "candwalk", "state": "idle", "idle_min": 39, "closed": True}, {"id": "b1", "role": "builder", "state": "live"}], "builders_target": 1, "fix_plans_due": [{"for": "docsinfo", "posted": True}]}
    assert cc.fleet_rules(fine) == []
