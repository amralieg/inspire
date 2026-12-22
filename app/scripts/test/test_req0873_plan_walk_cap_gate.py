import json
import os
import subprocess
import sys

SCRIPT = os.path.join(os.path.dirname(__file__), "..", "plan_walk_cap_gate.py")


def run(tmp_path, plan, *extra):
    f = tmp_path / "plan.json"
    f.write_text(json.dumps(plan))
    return subprocess.run([sys.executable, SCRIPT, "--plan", str(f), *extra], capture_output=True, text=True)


def test_too_many_walks_and_an_unposted_burn_are_flagged(tmp_path):
    walks = [{"id": "w%d" % i, "workspace": "ws"} for i in range(7)]
    out = run(tmp_path, {"walks": walks, "posted": {"burn": None, "ci_new_failures": 2}})
    assert out.returncode == 1
    assert "VIOLATION walks " in out.stdout and "VIOLATION burn " in out.stdout
    assert "ci_new_failures" not in out.stdout


def test_a_capped_plan_with_both_figures_passes(tmp_path):
    walks = [{"id": "w%d" % i, "workspace": "ws"} for i in range(6)]
    out = run(tmp_path, {"walks": walks, "posted": {"burn": 3, "ci_new_failures": 0}})
    assert out.returncode == 0 and out.stdout == ""
