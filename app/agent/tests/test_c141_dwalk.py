import importlib.util
import json
import pathlib

SPEC = importlib.util.spec_from_file_location("conduct_check", pathlib.Path(__file__).resolve().parents[2] / "scripts" / "conduct_check.py")
cc = importlib.util.module_from_spec(SPEC)
SPEC.loader.exec_module(cc)


def test_a_walk_never_grants_nor_starts_a_whole_schema_discover_while_one_runs():
    steps = [{"name": "g", "kind": "grant"}, {"name": "d", "kind": "whole_schema_discover"}, {"name": "w", "kind": "wizard"}]
    assert cc.walk_scope({"walk_steps": steps, "discover_running": True}) == ["walk step g runs a grant", "walk step d starts a whole-schema Discover while one runs"]
    assert cc.walk_scope({"walk_steps": steps[1:], "discover_running": False}) == []
