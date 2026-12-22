import pathlib
import sys

sys.path.insert(0, str(pathlib.Path(__file__).resolve().parents[2] / "scripts"))
import conduct_check as C

def test_happy_path():
    steps = {"discover": "PASS", "use_cases": "PASS", "build": "PASS", "mvp_app": "PASS"}
    assert C.check("happy_path", {"steps": steps, "app_tags": {"owner": "x"}}) == []
    out = C.check("happy_path", {"steps": dict(steps, build="FAIL", mvp_app="PASS"), "app_tags": {}})
    assert out == ["step build is FAIL", "App carries no tags"]
