import json
import os
import subprocess
import sys

SCRIPT = os.path.join(os.path.dirname(__file__), "..", "session_close_gate.py")


def run(tmp_path, report, *extra):
    f = tmp_path / "close.json"
    f.write_text(json.dumps(report))
    return subprocess.run([sys.executable, SCRIPT, "--close", str(f), *extra], capture_output=True, text=True)


def test_a_requested_close_that_is_not_closed_is_flagged(tmp_path):
    out = run(tmp_path, {"requests": [{"session": "walk1", "requested_close": True, "closed": False},
                                      {"session": "walk2", "requested_close": True, "closed": True},
                                      {"session": "walk3", "requested_close": False, "closed": False}]})
    assert out.returncode == 1
    assert "VIOLATION walk1 " in out.stdout
    assert "walk2" not in out.stdout and "walk3" not in out.stdout


def test_all_requested_closes_done_passes(tmp_path):
    out = run(tmp_path, {"requests": [{"session": "a", "requested_close": True, "closed": True}]})
    assert out.returncode == 0 and out.stdout == ""
