import json
import os
import subprocess
import sys

SCRIPT = os.path.join(os.path.dirname(__file__), "..", "opus_burn_gate.py")


def run(tmp_path, report, *extra):
    f = tmp_path / "in.json"
    f.write_text(json.dumps(report))
    return subprocess.run([sys.executable, SCRIPT, "--burn", str(f), *extra], capture_output=True, text=True)


def test_an_hour_over_the_cap_and_unposted_feasibility_are_flagged(tmp_path):
    out = run(tmp_path, {"hourly": [{"hour": "10", "opus_usd": 9.5}, {"hour": "11", "opus_usd": 8}],
                         "m1_posted": True, "m3_feasibility_posted": False})
    assert out.returncode == 1
    assert "VIOLATION 10 " in out.stdout and "VIOLATION m3_feasibility " in out.stdout
    assert "VIOLATION 11 " not in out.stdout and "m1 " not in out.stdout


def test_hours_within_the_cap_and_both_posted_passes(tmp_path):
    out = run(tmp_path, {"hourly": [{"hour": "10", "opus_usd": 8}], "m1_posted": True, "m3_feasibility_posted": True})
    assert out.returncode == 0 and out.stdout == ""
