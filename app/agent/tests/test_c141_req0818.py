import importlib.util
import json
import pathlib

SPEC = importlib.util.spec_from_file_location("conduct_check", pathlib.Path(__file__).resolve().parents[2] / "scripts" / "conduct_check.py")
cc = importlib.util.module_from_spec(SPEC)
SPEC.loader.exec_module(cc)


def test_a_done_report_must_carry_sha_merge_and_walk():
    ok = {"sha": "6b8ac07ae", "merged": "2262e1282", "walk": "wscale3"}
    assert cc.beat_problems({"done_reports": [ok], "counts": {}, "sessions": ["a"], "eta": "1", "eta_cause": "c"}) == []
    got = cc.beat_problems({"done_reports": [{**ok, "walk": ""}, {**ok, "merged": None}]})
    assert "DONE report 6b8ac07ae has no walk" in got and "DONE report 6b8ac07ae has no merged" in got
