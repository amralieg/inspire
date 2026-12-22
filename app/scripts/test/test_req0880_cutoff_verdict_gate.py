import json
import os
import subprocess
import sys

SCRIPT = os.path.join(os.path.dirname(__file__), "..", "cutoff_verdict_gate.py")


def run(tmp_path, report, *extra):
    f = tmp_path / "in.json"
    f.write_text(json.dumps(report))
    return subprocess.run([sys.executable, SCRIPT, "--cutoff", str(f), *extra], capture_output=True, text=True)


def test_a_missing_or_late_item_and_an_unrerun_internal_error_are_flagged(tmp_path):
    out = run(tmp_path, {"cutoff": "18:00Z", "posted": [{"item": "m1_compare", "at": "18:05Z"}],
                         "runs": [{"id": "r1", "state": "INTERNAL_ERROR", "rerun_started": False},
                                  {"id": "r2", "state": "INTERNAL_ERROR", "rerun_started": True},
                                  {"id": "r3", "state": "SUCCESS", "rerun_started": False}]})
    assert out.returncode == 1
    assert "VIOLATION m1_compare " in out.stdout and "VIOLATION merge_verdict " in out.stdout and "VIOLATION r1 " in out.stdout
    assert "r2" not in out.stdout and "r3" not in out.stdout


def test_both_items_on_time_and_reruns_started_passes(tmp_path):
    out = run(tmp_path, {"cutoff": "18:00Z", "posted": [{"item": "m1_compare", "at": "17:50Z"}, {"item": "merge_verdict", "at": "18:00Z"}],
                         "runs": [{"id": "r2", "state": "INTERNAL_ERROR", "rerun_started": True}]})
    assert out.returncode == 0 and out.stdout == ""
