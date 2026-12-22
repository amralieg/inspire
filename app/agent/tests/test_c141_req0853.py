import importlib.util
import json
import pathlib

SPEC = importlib.util.spec_from_file_location("conduct_check", pathlib.Path(__file__).resolve().parents[2] / "scripts" / "conduct_check.py")
cc = importlib.util.module_from_spec(SPEC)
SPEC.loader.exec_module(cc)


def test_merge_only_at_zero_new_failures_else_send_them():
    assert cc.merge_gate({"merge": {"new_failures": 0, "merged": True}}) == []
    assert cc.merge_gate({"merge": {"new_failures": 4, "merged": True}}) == ["merged with new failures"]
    assert cc.merge_gate({"merge": {"new_failures": 4, "merged": False}}) == ["new failures were not sent to the governor"]
    assert cc.merge_gate({"merge": {"new_failures": 4, "merged": False, "failures_sent": True}}) == []
